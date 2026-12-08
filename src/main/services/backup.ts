import { spawn } from 'node:child_process'
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGunzip, createGzip } from 'node:zlib'
import type { BackupEntry, BackupFile, BackupSettings, DatabaseInfo } from '@shared/types'
import { selectExpired } from '../core/retention'
import type { MariaTools } from './mariadb'
import { run } from './process'

const SYSTEM_DBS = new Set(['information_schema', 'performance_schema', 'mysql', 'sys'])
const NAME = /^[A-Za-z0-9_$-]{1,64}$/

const stamp = (d: Date): string =>
  d.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)

export class BackupService {
  constructor(private dir: string) {}

  async databases(tools: MariaTools, conn: string[]): Promise<DatabaseInfo[]> {
    const sql =
      'SELECT s.schema_name, COUNT(t.table_name), COALESCE(SUM(t.data_length + t.index_length), 0) FROM information_schema.schemata s LEFT JOIN information_schema.tables t ON t.table_schema = s.schema_name GROUP BY s.schema_name ORDER BY s.schema_name'
    const r = await run(tools.client, [...conn, '-N', '-B', '-e', sql], { timeoutMs: 30000 })
    if (r.code !== 0) throw new Error(r.stderr.trim() || 'Could not list databases')
    return r.stdout
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [name = '', tables = '0', bytes = '0'] = line.split('\t')
        return { name, tables: Number(tables), bytes: Number(bytes) }
      })
      .filter((d) => !SYSTEM_DBS.has(d.name))
  }

  list(): BackupEntry[] {
    if (!existsSync(this.dir)) return []
    return readdirSync(this.dir)
      .map((id) => join(this.dir, id, 'manifest.json'))
      .filter((f) => existsSync(f))
      .map((f) => JSON.parse(readFileSync(f, 'utf8')) as BackupEntry)
      .sort((a, b) => b.createdAt - a.createdAt)
  }

  private dumpOne(tools: MariaTools, conn: string[], db: string, file: string): Promise<void> {
    const child = spawn(
      tools.dump,
      [...conn, '--single-transaction', '--routines', '--triggers', '--events', '--default-character-set=utf8mb4', db],
      { windowsHide: true }
    )
    let stderr = ''
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()))
    const exit = new Promise<number | null>((r) => child.on('close', r))
    return pipeline(child.stdout, createGzip({ level: 6 }), createWriteStream(file)).then(async () => {
      const code = await exit
      if (code !== 0) throw new Error(`mariadb-dump ${db}: ${stderr.trim()}`)
    })
  }

  async create(tools: MariaTools, conn: string[], reason: string, onProgress?: (db: string, i: number, n: number) => void): Promise<BackupEntry> {
    const createdAt = Date.now()
    const id = `${stamp(new Date(createdAt))}-${reason}`
    const folder = join(this.dir, id)
    mkdirSync(folder, { recursive: true })
    const entry: BackupEntry = { id, createdAt, reason, ok: true, files: [] }
    try {
      const dbs = await this.databases(tools, conn)
      for (const [i, db] of dbs.entries()) {
        onProgress?.(db.name, i, dbs.length)
        const file = `${db.name}.sql.gz`
        await this.dumpOne(tools, conn, db.name, join(folder, file))
        const f: BackupFile = { database: db.name, file, bytes: statSync(join(folder, file)).size }
        entry.files.push(f)
      }
    } catch (err) {
      entry.ok = false
      entry.error = (err as Error).message
    }
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify(entry, null, 2))
    return entry
  }

  prune(settings: BackupSettings): string[] {
    const ok = this.list().filter((e) => e.ok && e.reason !== 'manual')
    const expired = selectExpired(ok, settings.keepDaily, settings.keepWeekly)
    for (const id of expired) rmSync(join(this.dir, id), { recursive: true, force: true })
    return expired
  }

  async restore(tools: MariaTools, conn: string[], id: string, database: string, target: string): Promise<void> {
    if (!NAME.test(target)) throw new Error('Invalid target database name')
    const entry = this.list().find((e) => e.id === id)
    const file = entry?.files.find((f) => f.database === database)
    if (!entry || !file) throw new Error('Backup not found')
    const create = await run(tools.client, [...conn, '-e', `CREATE DATABASE IF NOT EXISTS \`${target}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`])
    if (create.code !== 0) throw new Error(create.stderr.trim())
    const child = spawn(tools.client, [...conn, '--default-character-set=utf8mb4', target], { windowsHide: true })
    let stderr = ''
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()))
    const exit = new Promise<number | null>((r) => child.on('close', r))
    await pipeline(createReadStream(join(this.dir, id, file.file)), createGunzip(), child.stdin)
    const code = await exit
    if (code !== 0) throw new Error(stderr.trim() || `Restore failed with code ${code}`)
  }

  remove(id: string): void {
    if (!/^[\w-]+$/.test(id)) throw new Error('Invalid backup id')
    rmSync(join(this.dir, id), { recursive: true, force: true })
  }

  hasBackupToday(reason: string): boolean {
    const today = new Date().toDateString()
    return this.list().some((e) => e.ok && e.reason === reason && new Date(e.createdAt).toDateString() === today)
  }
}
