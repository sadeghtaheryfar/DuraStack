import { EventEmitter } from 'node:events'
import type { AppState, BackupEntry, ComponentId, DatabaseInfo, HealthReport, LogLine, PortCheck, ServiceId, Settings } from '@shared/types'
import { diagnoseLog, lastSession, parseCheckOutput } from './core/diagnose'
import type { Paths } from './paths'
import { Runtimes } from './runtimes'
import { Store } from './store'
import { ApacheService } from './services/apache'
import { BackupService } from './services/backup'
import { MariaDbService, mariaTools, readTail } from './services/mariadb'
import { checkPort, suggestPort } from './services/preflight'
import { run } from './services/process'

export class Stack extends EventEmitter {
  readonly store: Store
  readonly runtimes: Runtimes
  readonly mariadb: MariaDbService
  readonly apache: ApacheService
  readonly backups: BackupService
  private installing = new Map<ComponentId, AbortController>()
  private scheduler?: NodeJS.Timeout
  private quitting = false

  constructor(readonly paths: Paths) {
    super()
    this.store = new Store(paths.settingsFile, paths.stateFile, paths.www)
    this.runtimes = new Runtimes(paths.runtimes, paths.downloads)
    const s = this.store.settings
    const status = (): void => void this.emit('state', this.snapshot())
    const line = (service: ServiceId) => (l: string) => this.emit('log', { service, line: l, at: Date.now() } satisfies LogLine)
    this.mariadb = new MariaDbService(paths, status, line('mariadb'), s.mariadbPort)
    this.apache = new ApacheService(paths, status, line('apache'), s.apachePort)
    this.backups = new BackupService(paths.backups)
  }

  snapshot(): AppState {
    return {
      settings: this.store.settings,
      installed: this.runtimes.list(),
      services: [this.mariadb.status, this.apache.status],
      lastSessionClean: this.store.state.lastSessionClean,
      home: this.paths.home
    }
  }

  private runtime(component: ComponentId) {
    const r = this.runtimes.active(component, this.store.state.active[component])
    if (!r) throw new Error(`${component} is not installed yet. Install it from the Runtimes section.`)
    return r
  }

  async install(component: ComponentId): Promise<void> {
    if (this.installing.has(component)) return
    const ctrl = new AbortController()
    this.installing.set(component, ctrl)
    const s = this.store.settings
    const series = component === 'php' ? s.phpSeries : component === 'mariadb' ? s.mariadbSeries : ''
    try {
      const r = await this.runtimes.install(component, series, (p) => this.emit('progress', p), ctrl.signal)
      this.store.patchState({ active: { ...this.store.state.active, [component]: r.version } })
    } catch (err) {
      this.emit('progress', { component, phase: 'error', received: 0, total: 0, message: (err as Error).message })
      throw err
    } finally {
      this.installing.delete(component)
      this.emit('state', this.snapshot())
    }
  }

  cancelInstall(component: ComponentId): void {
    this.installing.get(component)?.abort()
  }

  async importArchive(component: ComponentId, file: string): Promise<void> {
    await this.runtimes.importLocal(component, file, (p) => this.emit('progress', p))
    const r = this.runtimes.active(component)
    if (r) this.store.patchState({ active: { ...this.store.state.active, [component]: r.version } })
    this.emit('state', this.snapshot())
  }

  async startService(id: ServiceId): Promise<void> {
    const s = this.store.settings
    if (id === 'mariadb') {
      const r = this.runtime('mariadb')
      await this.mariadb.start(r.dir, r.version, s.mariadbPort)
      this.store.patchState({ lastSessionClean: false, mariadbRunningSince: Date.now() })
    } else {
      const a = this.runtime('apache')
      const p = this.runtime('php')
      await this.apache.start({
        apacheRoot: a.dir,
        apacheVersion: `${a.version} · PHP ${p.version}`,
        phpRoot: p.dir,
        documentRoot: s.documentRoot,
        port: s.apachePort,
        dbPort: s.mariadbPort
      })
    }
  }

  async stopService(id: ServiceId): Promise<void> {
    if (id === 'apache') return this.apache.stop()
    if (!this.mariadb.running && this.mariadb.status.state !== 'error') return
    const r = this.runtime('mariadb')
    if (this.mariadb.running && this.store.settings.backup.beforeStop) {
      await this.backup('pre-stop').catch(() => undefined)
    }
    const { clean } = await this.mariadb.stop(r.dir, this.store.settings.stopTimeoutSec)
    this.store.patchState({ lastSessionClean: clean, mariadbRunningSince: null })
    this.emit('state', this.snapshot())
  }

  async startAll(): Promise<void> {
    await this.startService('mariadb')
    await this.startService('apache')
  }

  async stopAll(): Promise<void> {
    await this.apache.stop().catch(() => undefined)
    await this.stopService('mariadb').catch(() => undefined)
  }

  async shutdown(): Promise<void> {
    if (this.quitting) return
    this.quitting = true
    if (this.scheduler) clearInterval(this.scheduler)
    await this.stopAll()
  }

  private conn(): string[] {
    return this.mariadb.connArgs()
  }

  private requireDb(): ReturnType<typeof mariaTools> {
    if (!this.mariadb.running) throw new Error('Start MariaDB first.')
    return mariaTools(this.runtime('mariadb').dir)
  }

  databases(): Promise<DatabaseInfo[]> {
    return this.backups.databases(this.requireDb(), this.conn())
  }

  async backup(reason = 'manual'): Promise<BackupEntry> {
    const entry = await this.backups.create(this.requireDb(), this.conn(), reason, (db, i, n) =>
      this.emit('backup-progress', { db, i, n })
    )
    this.backups.prune(this.store.settings.backup)
    this.emit('backups', this.backups.list())
    return entry
  }

  async restore(id: string, database: string, target: string): Promise<void> {
    await this.backups.restore(this.requireDb(), this.conn(), id, database, target)
  }

  async health(): Promise<HealthReport> {
    const findings = diagnoseLog(lastSession(readTail(this.mariadb.errorLog)))
    let tables: HealthReport['tables'] = []
    if (this.mariadb.running) {
      const tools = mariaTools(this.runtime('mariadb').dir)
      const r = await run(tools.check, [...this.conn(), '--all-databases', '--check'], { timeoutMs: 600000 })
      tables = parseCheckOutput(r.stdout + r.stderr)
    }
    if (!this.store.state.lastSessionClean && !this.mariadb.running) {
      findings.unshift({
        code: 'unclean-exit',
        severity: 'warning',
        title: 'The last session did not end cleanly',
        explanation: 'MariaDB was not stopped through StackPilot last time (crash, power loss or forced kill).',
        fix: 'Start MariaDB and run this health check again. InnoDB recovers automatically from its redo log.'
      })
    }
    return { checkedAt: Date.now(), tables, findings }
  }

  async preflight(): Promise<{ mariadb: PortCheck; apache: PortCheck; suggestions: Record<ServiceId, number> }> {
    const s = this.store.settings
    const [m, a] = await Promise.all([
      this.mariadb.running ? Promise.resolve({ port: s.mariadbPort, free: true }) : checkPort(s.mariadbPort),
      this.apache.status.state === 'running' ? Promise.resolve({ port: s.apachePort, free: true }) : checkPort(s.apachePort)
    ])
    return {
      mariadb: m,
      apache: a,
      suggestions: {
        mariadb: m.free ? s.mariadbPort : await suggestPort(s.mariadbPort),
        apache: a.free ? s.apachePort : await suggestPort(s.apachePort)
      }
    }
  }

  updateSettings(next: Settings): Settings {
    const saved = this.store.updateSettings(next)
    if (!this.mariadb.running) this.mariadb.status.port = saved.mariadbPort
    if (this.apache.status.state !== 'running') this.apache.status.port = saved.apachePort
    this.emit('state', this.snapshot())
    return saved
  }

  logTail(service: ServiceId): string {
    const file = service === 'mariadb' ? this.mariadb.errorLog : `${this.paths.logs}\\apache-error.log`
    return readTail(file, 64 * 1024)
  }

  startScheduler(): void {
    this.scheduler = setInterval(() => {
      const b = this.store.settings.backup
      if (!b.enabled || !this.mariadb.running) return
      if (new Date().getHours() < b.hour || this.backups.hasBackupToday('daily')) return
      void this.backup('daily').catch(() => undefined)
    }, 10 * 60 * 1000)
  }
}
