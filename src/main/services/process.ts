import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process'
import { createWriteStream, type WriteStream } from 'node:fs'

export interface RunResult {
  code: number | null
  stdout: string
  stderr: string
}

export function run(
  exe: string,
  args: string[],
  opts: SpawnOptions & { timeoutMs?: number; input?: string } = {}
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { windowsHide: true, ...opts })
    let stdout = ''
    let stderr = ''
    child.stdout?.on('data', (d: Buffer) => (stdout += d.toString()))
    child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()))
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          child.kill()
          reject(new Error(`${exe} timed out after ${opts.timeoutMs} ms`))
        }, opts.timeoutMs)
      : undefined
    child.on('error', (err) => {
      if (timer) clearTimeout(timer)
      reject(err)
    })
    child.on('close', (code) => {
      if (timer) clearTimeout(timer)
      resolve({ code, stdout, stderr })
    })
    if (opts.input !== undefined) child.stdin?.end(opts.input)
  })
}

export async function killTree(pid: number): Promise<void> {
  await run('taskkill', ['/PID', String(pid), '/T', '/F']).catch(() => undefined)
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

export async function processName(pid: number): Promise<string | undefined> {
  const r = await run('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH']).catch(() => undefined)
  const m = r ? /^"([^"]+)"/.exec(r.stdout.trim()) : null
  return m?.[1]
}

export interface Supervised {
  child: ChildProcess
  exited: Promise<number | null>
}

export function supervise(
  exe: string,
  args: string[],
  opts: { cwd: string; env?: NodeJS.ProcessEnv; logFile: string; onLine: (line: string) => void }
): Supervised {
  const log: WriteStream = createWriteStream(opts.logFile, { flags: 'a' })
  const child = spawn(exe, args, { cwd: opts.cwd, env: opts.env, windowsHide: true, detached: false })
  const pipe = (buf: Buffer): void => {
    log.write(buf)
    for (const line of buf.toString().split(/\r?\n/)) if (line.trim()) opts.onLine(line)
  }
  child.stdout?.on('data', pipe)
  child.stderr?.on('data', pipe)
  const exited = new Promise<number | null>((resolve) => {
    child.on('exit', (code) => {
      log.end()
      resolve(code)
    })
    child.on('error', (err) => {
      opts.onLine(String(err))
      log.end()
      resolve(-1)
    })
  })
  return { child, exited }
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

export async function waitFor(check: () => Promise<boolean>, timeoutMs: number, stepMs = 500): Promise<boolean> {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) {
    if (await check()) return true
    await sleep(stepMs)
  }
  return false
}
