import { existsSync, readFileSync, statSync, openSync, readSync, closeSync, writeFileSync, mkdirSync } from 'node:fs'
import { totalmem } from 'node:os'
import { join } from 'node:path'
import type { ServiceStatus } from '@shared/types'
import { generateMyIni } from '../core/configs'
import { pickExe } from '../runtimes'
import type { Paths } from '../paths'
import { isAlive, killTree, processName, run, supervise, waitFor, type Supervised } from './process'
import { checkPort } from './preflight'

export interface MariaTools {
  server: string
  admin: string
  client: string
  dump: string
  check: string
  installDb: string
}

export function mariaTools(root: string): MariaTools {
  const bin = join(root, 'bin')
  return {
    server: pickExe(bin, ['mariadbd.exe', 'mysqld.exe']),
    admin: pickExe(bin, ['mariadb-admin.exe', 'mysqladmin.exe']),
    client: pickExe(bin, ['mariadb.exe', 'mysql.exe']),
    dump: pickExe(bin, ['mariadb-dump.exe', 'mysqldump.exe']),
    check: pickExe(bin, ['mariadb-check.exe', 'mysqlcheck.exe']),
    installDb: pickExe(bin, ['mariadb-install-db.exe', 'mysql_install_db.exe'])
  }
}

export function readTail(file: string, bytes = 256 * 1024): string {
  if (!existsSync(file)) return ''
  const size = statSync(file).size
  const start = Math.max(0, size - bytes)
  const fd = openSync(file, 'r')
  const buf = Buffer.alloc(size - start)
  readSync(fd, buf, 0, buf.length, start)
  closeSync(fd)
  return buf.toString('utf8')
}

export class MariaDbService {
  private proc?: Supervised
  status: ServiceStatus

  constructor(
    private paths: Paths,
    private emit: (s: ServiceStatus) => void,
    private onLine: (line: string) => void,
    port: number
  ) {
    this.status = { id: 'mariadb', state: 'stopped', port }
  }

  get errorLog(): string {
    return join(this.paths.logs, 'mariadb-error.log')
  }

  get iniFile(): string {
    return join(this.paths.config, 'my.ini')
  }

  get pidFile(): string {
    return join(this.paths.mariadbData, 'stackpilot.pid')
  }

  connArgs(): string[] {
    return ['--protocol=tcp', '--host=127.0.0.1', `--port=${this.status.port}`, '--user=root']
  }

  private set(patch: Partial<ServiceStatus>): void {
    this.status = { ...this.status, ...patch }
    this.emit(this.status)
  }

  async ensureInitialized(tools: MariaTools): Promise<void> {
    if (existsSync(join(this.paths.mariadbData, 'mysql'))) return
    mkdirSync(join(this.paths.mariadbData, '..'), { recursive: true })
    const r = await run(tools.installDb, [`--datadir=${this.paths.mariadbData}`, `--port=${this.status.port}`], {
      timeoutMs: 180000
    })
    if (r.code !== 0) throw new Error(`mariadb-install-db failed: ${r.stderr || r.stdout}`)
  }

  writeConfig(root: string): void {
    writeFileSync(
      this.iniFile,
      generateMyIni({
        baseDir: root,
        dataDir: this.paths.mariadbData,
        tmpDir: this.paths.tmp,
        errorLog: this.errorLog,
        pidFile: this.pidFile,
        port: this.status.port,
        totalMemBytes: totalmem()
      })
    )
  }

  private async foreignServerRunning(): Promise<number | undefined> {
    if (!existsSync(this.pidFile)) return undefined
    const pid = Number(readFileSync(this.pidFile, 'utf8').trim())
    if (!pid || !isAlive(pid) || pid === this.proc?.child.pid) return undefined
    const name = (await processName(pid))?.toLowerCase() ?? ''
    return name.includes('mariadbd') || name.includes('mysqld') ? pid : undefined
  }

  async ping(tools: MariaTools): Promise<boolean> {
    const r = await run(tools.admin, [...this.connArgs(), 'ping'], { timeoutMs: 5000 }).catch(() => undefined)
    return r?.code === 0
  }

  async start(root: string, version: string, port: number): Promise<void> {
    if (this.status.state === 'running' || this.status.state === 'starting') return
    this.status.port = port
    const tools = mariaTools(root)
    this.set({ state: 'starting', version, message: undefined })
    try {
      const foreign = await this.foreignServerRunning()
      if (foreign) throw new Error(`Another MariaDB process (PID ${foreign}) is already using this data directory.`)
      const pc = await checkPort(port)
      if (!pc.free) {
        const why = pc.exclusion
          ? `Port ${port} is reserved by Windows (range ${pc.exclusion.start}-${pc.exclusion.end}).`
          : `Port ${port} is in use${pc.owner ? ` by ${pc.owner.name ?? 'PID'} (${pc.owner.pid})` : ''}.`
        throw new Error(why)
      }
      await this.ensureInitialized(tools)
      this.writeConfig(root)
      const proc = supervise(tools.server, [`--defaults-file=${this.iniFile}`], {
        cwd: root,
        logFile: join(this.paths.logs, 'mariadb-console.log'),
        onLine: this.onLine
      })
      this.proc = proc
      let exitedEarly = false
      void proc.exited.then(() => {
        exitedEarly = this.status.state === 'starting'
        if (this.status.state === 'running') {
          this.set({ state: 'error', pid: undefined, message: 'MariaDB exited unexpectedly. Run a health check.' })
        }
        this.proc = undefined
      })
      const ok = await waitFor(async () => exitedEarly || (await this.ping(tools)), 90000, 700)
      if (!ok || exitedEarly) throw new Error('MariaDB did not become ready. See the MariaDB log for details.')
      this.set({ state: 'running', pid: proc.child.pid, startedAt: Date.now() })
    } catch (err) {
      if (this.proc?.child.pid) await killTree(this.proc.child.pid)
      this.set({ state: 'error', pid: undefined, message: (err as Error).message })
      throw err
    }
  }

  async stop(root: string, timeoutSec: number): Promise<{ clean: boolean }> {
    const proc = this.proc
    if (!proc) {
      this.set({ state: 'stopped', pid: undefined })
      return { clean: true }
    }
    const tools = mariaTools(root)
    this.set({ state: 'stopping' })
    await run(tools.admin, [...this.connArgs(), 'shutdown'], { timeoutMs: timeoutSec * 1000 }).catch(() => undefined)
    const exited = await Promise.race([
      proc.exited.then(() => true),
      new Promise<boolean>((r) => setTimeout(() => r(false), timeoutSec * 1000))
    ])
    if (!exited && proc.child.pid) {
      await killTree(proc.child.pid)
      this.set({ state: 'stopped', pid: undefined, message: 'MariaDB had to be force-stopped. Run a health check.' })
      return { clean: false }
    }
    const clean = /Shutdown complete/.test(readTail(this.errorLog, 16 * 1024))
    this.set({ state: 'stopped', pid: undefined, startedAt: undefined, message: undefined })
    return { clean }
  }

  get running(): boolean {
    return this.status.state === 'running'
  }
}
