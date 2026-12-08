import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ServiceStatus } from '@shared/types'
import { generateHttpdConf, generatePhpIni, PHP_EXTENSIONS } from '../core/configs'
import type { Paths } from '../paths'
import { killTree, supervise, waitFor, type Supervised } from './process'
import { checkPort } from './preflight'
import { readTail } from './mariadb'

const MISSING_DLL = 3221225781

const WELCOME = `<?php
$db = @mysqli_connect('127.0.0.1', 'root', '', '', (int) getenv('STACKPILOT_DB_PORT'));
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>StackPilot is running</title>
<style>body{font-family:system-ui,sans-serif;background:#0b1020;color:#e6e9f2;display:grid;place-items:center;min-height:100vh;margin:0}
main{max-width:640px;padding:40px;border:1px solid #243049;border-radius:16px;background:#111831}
h1{margin-top:0}code{background:#1b2440;padding:2px 6px;border-radius:6px}.ok{color:#4ade80}.bad{color:#f87171}</style></head>
<body><main><h1>StackPilot is running</h1>
<p>PHP <code><?= PHP_VERSION ?></code> on Apache.</p>
<p>MariaDB: <?= $db ? '<span class="ok">connected (' . htmlspecialchars(mysqli_get_server_info($db)) . ')</span>' : '<span class="bad">not reachable</span>' ?></p>
<p>Put your projects in this folder and open them at <code>http://localhost:<?= $_SERVER['SERVER_PORT'] ?>/</code>.</p>
</main></body></html>
`

export class ApacheService {
  private proc?: Supervised
  status: ServiceStatus

  constructor(
    private paths: Paths,
    private emit: (s: ServiceStatus) => void,
    private onLine: (line: string) => void,
    port: number
  ) {
    this.status = { id: 'apache', state: 'stopped', port }
  }

  private set(patch: Partial<ServiceStatus>): void {
    this.status = { ...this.status, ...patch }
    this.emit(this.status)
  }

  get confFile(): string {
    return join(this.paths.config, 'httpd.conf')
  }

  get phpIniDir(): string {
    return join(this.paths.config, 'php')
  }

  writeConfig(apacheRoot: string, phpRoot: string, documentRoot: string): void {
    mkdirSync(this.phpIniDir, { recursive: true })
    mkdirSync(documentRoot, { recursive: true })
    const extDir = join(phpRoot, 'ext')
    const available = existsSync(extDir) ? readdirSync(extDir) : []
    const extensions = PHP_EXTENSIONS.filter((e) => available.includes(`php_${e}.dll`))
    writeFileSync(
      join(this.phpIniDir, 'php.ini'),
      generatePhpIni({ phpDir: phpRoot, tmpDir: this.paths.tmp, errorLog: join(this.paths.logs, 'php-error.log'), extensions })
    )
    const phpModule = readdirSync(phpRoot).find((f) => /^php\d+apache2_4\.dll$/i.test(f))
    if (!phpModule) throw new Error('This PHP build has no Apache module. Use a thread-safe (TS) PHP build.')
    writeFileSync(
      this.confFile,
      generateHttpdConf({
        serverRoot: apacheRoot,
        port: this.status.port,
        documentRoot,
        logsDir: this.paths.logs,
        pidFile: join(this.paths.logs, 'httpd.pid'),
        phpDir: phpRoot,
        phpIniDir: this.phpIniDir,
        phpModule
      })
    )
    const index = join(documentRoot, 'index.php')
    if (!existsSync(index) && readdirSync(documentRoot).length === 0) writeFileSync(index, WELCOME)
  }

  private async responds(port: number): Promise<boolean> {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) })
      return res.status > 0
    } catch {
      return false
    }
  }

  async start(o: {
    apacheRoot: string
    apacheVersion: string
    phpRoot: string
    documentRoot: string
    port: number
    dbPort: number
  }): Promise<void> {
    if (this.status.state === 'running' || this.status.state === 'starting') return
    this.status.port = o.port
    this.set({ state: 'starting', version: o.apacheVersion, message: undefined })
    try {
      const pc = await checkPort(o.port)
      if (!pc.free) {
        throw new Error(
          pc.exclusion
            ? `Port ${o.port} is reserved by Windows (range ${pc.exclusion.start}-${pc.exclusion.end}).`
            : `Port ${o.port} is in use${pc.owner ? ` by ${pc.owner.name ?? 'PID'} (${pc.owner.pid})` : ''}.`
        )
      }
      this.writeConfig(o.apacheRoot, o.phpRoot, o.documentRoot)
      const env = {
        ...process.env,
        PATH: `${o.phpRoot};${process.env.PATH ?? ''}`,
        PHPRC: this.phpIniDir,
        STACKPILOT_DB_PORT: String(o.dbPort)
      }
      const proc = supervise(join(o.apacheRoot, 'bin', 'httpd.exe'), ['-f', this.confFile, '-d', o.apacheRoot], {
        cwd: o.apacheRoot,
        env,
        logFile: join(this.paths.logs, 'apache-console.log'),
        onLine: this.onLine
      })
      this.proc = proc
      let exitCode: number | null | undefined
      void proc.exited.then((code) => {
        exitCode = code
        if (this.status.state === 'running') this.set({ state: 'error', pid: undefined, message: 'Apache exited unexpectedly.' })
        this.proc = undefined
      })
      const ok = await waitFor(async () => exitCode !== undefined || (await this.responds(o.port)), 30000, 500)
      if (exitCode === MISSING_DLL) {
        throw new Error(
          'Apache needs the Microsoft Visual C++ Redistributable (x64). Install it from https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist'
        )
      }
      if (!ok || exitCode !== undefined) {
        const tail = readTail(join(this.paths.logs, 'apache-error.log'), 2048).trim().split(/\r?\n/).slice(-3).join(' ')
        throw new Error(`Apache did not start. ${tail}`)
      }
      this.set({ state: 'running', pid: proc.child.pid, startedAt: Date.now() })
    } catch (err) {
      if (this.proc?.child.pid) await killTree(this.proc.child.pid)
      this.set({ state: 'error', pid: undefined, message: (err as Error).message })
      throw err
    }
  }

  async stop(): Promise<void> {
    const proc = this.proc
    if (proc?.child.pid) {
      this.set({ state: 'stopping' })
      await killTree(proc.child.pid)
      await Promise.race([proc.exited, new Promise((r) => setTimeout(r, 5000))])
    }
    this.set({ state: 'stopped', pid: undefined, startedAt: undefined, message: undefined })
  }
}
