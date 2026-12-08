import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import extract from 'extract-zip'
import type { ComponentId, DownloadProgress, InstalledRuntime, RuntimeRelease } from '@shared/types'
import {
  APACHE_BASE,
  APACHE_INDEX_URL,
  MARIADB_API,
  PHP_RELEASES_URL,
  parseApacheChecksum,
  parseApacheIndex,
  pickMariaDbRelease,
  pickPhpRelease
} from './core/sources'
import { downloadVerified, fetchJson, fetchText, sha256File } from './download'

const MARKER = '.stackpilot.json'

const ROOT_PROBE: Record<ComponentId, string[]> = {
  mariadb: ['bin/mariadbd.exe', 'bin/mysqld.exe'],
  apache: ['bin/httpd.exe'],
  php: ['php.exe']
}

export async function resolveRelease(component: ComponentId, series: string): Promise<RuntimeRelease> {
  if (component === 'php') return pickPhpRelease(await fetchJson(PHP_RELEASES_URL), series)
  if (component === 'mariadb') return pickMariaDbRelease(await fetchJson(`${MARIADB_API}/${series}/latest/`))
  const link = parseApacheIndex(await fetchText(APACHE_INDEX_URL))
  const sha256 = parseApacheChecksum(await fetchText(`${link.url}.txt`))
  return { component: 'apache', version: link.version, url: link.url, sha256, fileName: link.fileName }
}

async function expectedChecksum(component: ComponentId, name: string): Promise<{ sha256: string; version: string }> {
  if (component === 'apache') {
    const m = /^httpd-([\d.]+)-\d+-Win64-VS(\d+)\.zip$/.exec(name)
    if (!m?.[1] || !m[2]) throw new Error('Expected an Apache Lounge file named like httpd-2.4.x-xxxxxx-Win64-VSxx.zip')
    const sha256 = parseApacheChecksum(await fetchText(`${APACHE_BASE}/download/VS${m[2]}/binaries/${name}.txt`))
    return { sha256, version: m[1] }
  }
  if (component === 'php') {
    const m = /^php-(\d+\.\d+)\.\d+-Win32-vs\d+-x64\.zip$/.exec(name)
    if (!m?.[1]) throw new Error('Expected an official thread-safe PHP zip (php-8.x.y-Win32-vsNN-x64.zip)')
    const r = pickPhpRelease(await fetchJson(PHP_RELEASES_URL), m[1])
    if (r.fileName !== name) throw new Error(`Only the latest PHP ${m[1]} build (${r.fileName}) can be verified`)
    return { sha256: r.sha256, version: r.version }
  }
  const m = /^mariadb-((\d+\.\d+)\.\d+)-winx64\.zip$/.exec(name)
  if (!m?.[1] || !m[2]) throw new Error('Expected an official MariaDB zip (mariadb-x.y.z-winx64.zip)')
  const r = pickMariaDbRelease(await fetchJson(`${MARIADB_API}/${m[1]}/`))
  return { sha256: r.sha256, version: r.version }
}

function findRoot(dir: string, component: ComponentId, depth = 2): string | undefined {
  if (ROOT_PROBE[component].some((p) => existsSync(join(dir, p)))) return dir
  if (depth === 0) return undefined
  for (const name of readdirSync(dir)) {
    const sub = join(dir, name)
    if (statSync(sub).isDirectory()) {
      const found = findRoot(sub, component, depth - 1)
      if (found) return found
    }
  }
  return undefined
}

export class Runtimes {
  constructor(
    private runtimesDir: string,
    private downloadsDir: string
  ) {}

  list(): InstalledRuntime[] {
    const out: InstalledRuntime[] = []
    for (const component of ['mariadb', 'php', 'apache'] as ComponentId[]) {
      const base = join(this.runtimesDir, component)
      if (!existsSync(base)) continue
      for (const version of readdirSync(base)) {
        const marker = join(base, version, MARKER)
        if (!existsSync(marker)) continue
        const meta = JSON.parse(readFileSync(marker, 'utf8')) as { root: string }
        out.push({ component, version, dir: meta.root })
      }
    }
    return out.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))
  }

  active(component: ComponentId, preferred?: string): InstalledRuntime | undefined {
    const all = this.list().filter((r) => r.component === component)
    return all.find((r) => r.version === preferred) ?? all[0]
  }

  async install(
    component: ComponentId,
    series: string,
    onProgress: (p: DownloadProgress) => void,
    signal?: AbortSignal
  ): Promise<InstalledRuntime> {
    onProgress({ component, phase: 'resolving', received: 0, total: 0 })
    const release = await resolveRelease(component, series)
    const existing = this.list().find((r) => r.component === component && r.version === release.version)
    if (existing) {
      onProgress({ component, phase: 'done', received: 1, total: 1, version: release.version })
      return existing
    }
    const archive = join(this.downloadsDir, release.fileName)
    await downloadVerified({
      url: release.url,
      sha256: release.sha256,
      dest: archive,
      signal,
      onProgress: (received, total) =>
        onProgress({ component, phase: 'downloading', received, total, version: release.version })
    })
    return this.unpack(component, release.version, release.sha256, archive, onProgress)
  }

  private async unpack(
    component: ComponentId,
    version: string,
    sha256: string,
    archive: string,
    onProgress: (p: DownloadProgress) => void
  ): Promise<InstalledRuntime> {
    onProgress({ component, phase: 'extracting', received: 0, total: 0, version })
    const target = join(this.runtimesDir, component, version)
    const staging = `${target}.staging`
    rmSync(staging, { recursive: true, force: true })
    await extract(archive, { dir: staging })
    rmSync(target, { recursive: true, force: true })
    renameSync(staging, target)
    const root = findRoot(target, component)
    if (!root) throw new Error(`Unexpected ${component} archive layout`)
    writeFileSync(join(target, MARKER), JSON.stringify({ component, version, root, sha256 }))
    onProgress({ component, phase: 'done', received: 1, total: 1, version })
    return { component, version, dir: root }
  }

  async importLocal(
    component: ComponentId,
    file: string,
    onProgress: (p: DownloadProgress) => void
  ): Promise<InstalledRuntime> {
    const name = basename(file)
    const expected = await expectedChecksum(component, name)
    onProgress({ component, phase: 'verifying', received: 0, total: 0, version: expected.version })
    const actual = await sha256File(file)
    if (actual !== expected.sha256) throw new Error(`Checksum mismatch for ${name}. The file is not an official build.`)
    return this.unpack(component, expected.version, actual, file, onProgress)
  }
}

export function pickExe(dir: string, candidates: string[]): string {
  for (const c of candidates) {
    const p = join(dir, c)
    if (existsSync(p)) return p
  }
  throw new Error(`None of ${candidates.join(', ')} found in ${dir}`)
}
