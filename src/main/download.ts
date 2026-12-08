import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, renameSync, rmSync, statSync } from 'node:fs'
import { Readable } from 'node:stream'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'

export const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) StackPilot/0.1'

export async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
  if (!res.ok) throw new Error(`GET ${url} failed with HTTP ${res.status}`)
  return res.text()
}

export async function fetchJson(url: string): Promise<unknown> {
  return JSON.parse(await fetchText(url))
}

export async function sha256File(file: string): Promise<string> {
  const { createReadStream } = await import('node:fs')
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer)
  return hash.digest('hex')
}

export interface DownloadOptions {
  url: string
  sha256: string
  dest: string
  signal?: AbortSignal
  onProgress?: (received: number, total: number) => void
}

export async function downloadVerified(o: DownloadOptions): Promise<void> {
  if (existsSync(o.dest) && (await sha256File(o.dest)) === o.sha256) return
  const part = `${o.dest}.part`
  const res = await fetch(o.url, { headers: { 'User-Agent': USER_AGENT }, signal: o.signal, redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status} for ${o.url}`)
  const total = Number(res.headers.get('content-length') ?? 0)
  const hash = createHash('sha256')
  const out = createWriteStream(part)
  let received = 0
  let lastTick = 0
  try {
    for await (const chunk of Readable.fromWeb(res.body as WebReadableStream<Uint8Array>)) {
      const buf = chunk as Buffer
      hash.update(buf)
      received += buf.length
      if (!out.write(buf)) await new Promise<void>((r) => out.once('drain', () => r()))
      const now = Date.now()
      if (now - lastTick > 150) {
        lastTick = now
        o.onProgress?.(received, total)
      }
    }
    await new Promise<void>((resolve, reject) => out.end((err?: Error | null) => (err ? reject(err) : resolve())))
  } catch (err) {
    out.destroy()
    rmSync(part, { force: true })
    throw err
  }
  o.onProgress?.(received, total)
  const digest = hash.digest('hex')
  if (digest !== o.sha256.toLowerCase()) {
    rmSync(part, { force: true })
    throw new Error(`Checksum mismatch for ${o.url}: expected ${o.sha256}, got ${digest}`)
  }
  if (total && statSync(part).size !== total) {
    rmSync(part, { force: true })
    throw new Error('Downloaded size does not match Content-Length')
  }
  renameSync(part, o.dest)
}
