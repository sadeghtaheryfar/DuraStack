import { describe, expect, it } from 'vitest'
import { findExclusion, parseExcludedPortRanges, parseNetstatOwner } from '../src/main/core/ports'
import {
  parseApacheChecksum,
  parseApacheIndex,
  pickMariaDbRelease,
  pickPhpRelease
} from '../src/main/core/sources'
import { bufferPoolSize, generateHttpdConf, generateMyIni } from '../src/main/core/configs'
import { selectExpired } from '../src/main/core/retention'
import { diagnoseLog, lastSession, parseCheckOutput } from '../src/main/core/diagnose'

const NETSH = `
Protocol tcp Port Exclusion Ranges

Start Port    End Port
----------    --------
      2323        2323     *
      3257        3356
      5357        5357
     50000       50059     *

* - Administered port exclusions.
`

describe('ports', () => {
  it('parses WinNAT exclusion ranges', () => {
    const ranges = parseExcludedPortRanges(NETSH)
    expect(ranges).toHaveLength(4)
    expect(ranges[0]).toEqual({ start: 2323, end: 2323, administered: true })
    expect(findExclusion(3306, ranges)).toEqual({ start: 3257, end: 3356, administered: false })
    expect(findExclusion(8080, ranges)).toBeUndefined()
  })

  it('finds the listening owner from netstat', () => {
    const out = `  TCP    127.0.0.1:3506    127.0.0.1:3306    SYN_SENT    26300
  TCP    0.0.0.0:3306           0.0.0.0:0              LISTENING       9088`
    expect(parseNetstatOwner(out, 3306)).toEqual({ pid: 9088 })
    expect(parseNetstatOwner(out, 80)).toBeUndefined()
  })
})

describe('sources', () => {
  it('picks the newest thread-safe x64 PHP build', () => {
    const json = {
      '8.4': {
        version: '8.4.28',
        'nts-vs17-x64': { zip: { path: 'php-8.4.28-nts-Win32-vs17-x64.zip', sha256: 'a'.repeat(64) } },
        'ts-vs17-x64': {
          mtime: '2026-11-19T14:20:06+00:00',
          zip: {
            path: 'php-8.4.28-Win32-vs17-x64.zip',
            size: '33.91MB',
            sha256: '59ccaa095d0f0c3fbb9f7e2bfd86713ebac032d5783cc22bc8934e2285629999'
          }
        }
      }
    }
    const r = pickPhpRelease(json, '8.4')
    expect(r.version).toBe('8.4.28')
    expect(r.url).toBe('https://downloads.php.net/~windows/releases/php-8.4.28-Win32-vs17-x64.zip')
    expect(r.sha256).toMatch(/^59ccaa/)
  })

  it('picks the MariaDB Windows ZIP and forces https', () => {
    const json = {
      releases: {
        '11.4.14': {
          release_id: '11.4.14',
          files: [
            { file_name: 'mariadb-11.4.14.tar.gz', package_type: 'source', os: null, cpu: null },
            {
              file_name: 'mariadb-11.4.14-winx64.zip',
              package_type: 'ZIP file',
              os: 'Windows',
              cpu: 'x86_64',
              checksum: { sha256sum: '9d9b410eb7b65f6616f29d933d76ee90cf7af4ba179a2d437e0f09f5bf6650df' },
              file_download_url: 'http://downloads.mariadb.org/rest-api/mariadb/11.4.14/mariadb-11.4.14-winx64.zip'
            }
          ]
        }
      }
    }
    const r = pickMariaDbRelease(json)
    expect(r.version).toBe('11.4.14')
    expect(pickMariaDbRelease({ release_data: json.releases }).sha256).toBe(r.sha256)
    expect(r.url.startsWith('https://')).toBe(true)
  })

  it('parses Apache Lounge index and checksum file', () => {
    const html = '<a href="/download/VS18/binaries/httpd-2.4.71-261112-Win64-VS18.zip">httpd</a>'
    const link = parseApacheIndex(html)
    expect(link.version).toBe('2.4.71')
    expect(link.url).toBe('https://www.apachelounge.com/download/VS18/binaries/httpd-2.4.71-261112-Win64-VS18.zip')
    const txt = `SHA1-Checksum for: httpd-2.4.71-261112-Win64-VS18.zip:\r\n3493F205D220F13651AD564C48F51F43C080C5FC\r\n\r\nSHA256-Checksum for: httpd-2.4.71-261112-Win64-VS18.zip:\r\n44961A929DFF16B767B3ADBCEA55760A942A00239B2891DC55806BE34029E1FC\r\n`
    expect(parseApacheChecksum(txt)).toBe('44961a929dff16b767b3adbcea55760a942a00239b2891dc55806be34029e1fc')
  })
})

describe('configs', () => {
  it('sizes the buffer pool from RAM within bounds', () => {
    const GB = 1024 ** 3
    expect(bufferPoolSize(1 * GB)).toBe(256 * 1024 ** 2)
    expect(bufferPoolSize(8 * GB)).toBe(2 * GB)
    expect(bufferPoolSize(64 * GB)).toBe(4 * GB)
  })

  it('writes crash-safe MariaDB settings', () => {
    const ini = generateMyIni({
      baseDir: 'C:\\rt\\mariadb',
      dataDir: 'C:\\data',
      tmpDir: 'C:\\tmp',
      errorLog: 'C:\\logs\\mariadb.log',
      pidFile: 'C:\\data\\mariadb.pid',
      port: 3307,
      totalMemBytes: 32 * 1024 ** 3
    })
    expect(ini).toContain('datadir="C:/data"')
    expect(ini).toContain('innodb_flush_log_at_trx_commit=1')
    expect(ini).toContain('aria_recover_options=BACKUP,FORCE')
    expect(ini).toContain('bind-address=127.0.0.1')
    expect(ini).toContain('innodb_buffer_pool_size=4096M')
  })

  it('wires PHP into Apache', () => {
    const conf = generateHttpdConf({
      serverRoot: 'C:\\rt\\apache',
      port: 8080,
      documentRoot: 'C:\\www',
      logsDir: 'C:\\logs',
      pidFile: 'C:\\logs\\httpd.pid',
      phpDir: 'C:\\rt\\php',
      phpIniDir: 'C:\\cfg',
      phpModule: 'php8apache2_4.dll'
    })
    expect(conf).toContain('Listen 127.0.0.1:8080')
    expect(conf).toContain('LoadModule php_module "C:/rt/php/php8apache2_4.dll"')
  })
})

describe('retention', () => {
  it('keeps daily and weekly backups', () => {
    const day = 86400000
    const base = Date.UTC(2026, 11, 8, 3)
    const entries = Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, createdAt: base - i * day }))
    const expired = selectExpired(entries, 7, 4)
    const kept = entries.filter((e) => !expired.includes(e.id)).map((e) => e.id)
    expect(kept.slice(0, 7)).toEqual(['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'])
    expect(kept.length).toBeGreaterThanOrEqual(7)
    expect(kept.length).toBeLessThanOrEqual(11)
    expect(expired).toContain('b29')
  })
})

describe('diagnose', () => {
  it('recognises the classic failure signatures', () => {
    const log = `2026-12-06 20:39:55 0 [ERROR] InnoDB: Page [page id: space=0, page number=7] log sequence number 1109987087 is in the future! Current system log sequence number 300306.
2026-12-06 20:39:55 0 [ERROR] Can't start server: Bind on TCP/IP port. Got error: 10013: An attempt was made to access a socket in a way forbidden by its access permissions.`
    const codes = diagnoseLog(log).map((f) => f.code)
    expect(codes).toContain('lsn-future')
    expect(codes).toContain('port-forbidden')
  })

  it('only looks at the last session', () => {
    const log = 'Starting MariaDB old\nis marked as crashed\nStarting MariaDB new\nready'
    expect(diagnoseLog(lastSession(log))).toHaveLength(0)
  })

  it('parses mariadb-check output', () => {
    const out = `deli_gold.products                                 OK
mysql.db
error    : Table is from another system and must be zerofilled or repaired to be usable on this system
error    : Corrupt
mysql.user                                         OK`
    const r = parseCheckOutput(out)
    expect(r).toHaveLength(3)
    expect(r[1]).toMatchObject({ table: 'mysql.db', ok: false })
  })
})
