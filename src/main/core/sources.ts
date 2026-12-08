import { z } from 'zod'
import type { RuntimeRelease } from '@shared/types'

export const PHP_RELEASES_URL = 'https://downloads.php.net/~windows/releases/releases.json'
export const PHP_DOWNLOAD_BASE = 'https://downloads.php.net/~windows/releases/'
export const MARIADB_API = 'https://downloads.mariadb.org/rest-api/mariadb'
export const APACHE_INDEX_URL = 'https://www.apachelounge.com/download/'
export const APACHE_BASE = 'https://www.apachelounge.com'

const sha256 = z.string().regex(/^[0-9a-fA-F]{64}$/)

const phpBuild = z.object({ zip: z.object({ path: z.string(), sha256 }) })

export function pickPhpRelease(json: unknown, series: string): RuntimeRelease {
  const root = z.record(z.string(), z.unknown()).parse(json)
  const entry = z.record(z.string(), z.unknown()).parse(root[series])
  const version = z.string().parse(entry.version)
  const keys = Object.keys(entry)
    .map((k) => ({ k, vs: /^ts-vs(\d+)-x64$/.exec(k)?.[1] }))
    .filter((x): x is { k: string; vs: string } => x.vs !== undefined)
    .sort((a, b) => Number(b.vs) - Number(a.vs))
  const key = keys[0]?.k
  if (!key) throw new Error(`No thread-safe x64 build for PHP ${series}`)
  const build = phpBuild.parse(entry[key])
  return {
    component: 'php',
    version,
    url: PHP_DOWNLOAD_BASE + build.zip.path,
    sha256: build.zip.sha256.toLowerCase(),
    fileName: build.zip.path
  }
}

const mariaFile = z.object({
  file_name: z.string(),
  package_type: z.string(),
  os: z.string().nullable(),
  cpu: z.string().nullable(),
  file_download_url: z.string(),
  checksum: z.object({ sha256sum: sha256 })
})

const mariaRelease = z.record(z.string(), z.object({ release_id: z.string(), files: z.array(z.unknown()) }))
const mariaLatest = z.union([
  z.object({ releases: mariaRelease }).transform((d) => d.releases),
  z.object({ release_data: mariaRelease }).transform((d) => d.release_data)
])

export function pickMariaDbRelease(json: unknown): RuntimeRelease {
  const releases = mariaLatest.parse(json)
  const release = Object.values(releases)[0]
  if (!release) throw new Error('MariaDB API returned no releases')
  const file = release.files
    .map((f) => mariaFile.safeParse(f))
    .filter((r) => r.success)
    .map((r) => r.data)
    .find((f) => f.os === 'Windows' && f.cpu === 'x86_64' && f.package_type === 'ZIP file')
  if (!file) throw new Error(`No Windows x64 ZIP for MariaDB ${release.release_id}`)
  return {
    component: 'mariadb',
    version: release.release_id,
    url: file.file_download_url.replace(/^http:\/\//, 'https://'),
    sha256: file.checksum.sha256sum.toLowerCase(),
    fileName: file.file_name
  }
}

export interface ApacheLink {
  url: string
  fileName: string
  version: string
}

export function parseApacheIndex(html: string): ApacheLink {
  const match = /href="(\/download\/VS\d+\/binaries\/(httpd-([\d.]+)-\d+-Win64-VS\d+\.zip))"/.exec(html)
  if (!match?.[1] || !match[2] || !match[3]) throw new Error('Apache Win64 build not found on Apache Lounge')
  return { url: APACHE_BASE + match[1], fileName: match[2], version: match[3] }
}

export function parseApacheChecksum(text: string): string {
  const match = /SHA256-Checksum for:[^\r\n]*\r?\n\s*([0-9a-fA-F]{64})/.exec(text)
  if (!match?.[1]) throw new Error('SHA-256 checksum not found')
  return match[1].toLowerCase()
}
