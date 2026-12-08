import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { Stack } from '../../src/main/stack'
import type { Paths } from '../../src/main/paths'
import { mariaTools } from '../../src/main/services/mariadb'
import { run } from '../../src/main/services/process'

const root = resolve(__dirname, '../../.dev-home-int')
const shared = resolve(__dirname, '../../.dev-home')

function paths(): Paths {
  const p: Paths = {
    home: root,
    runtimes: join(root, 'runtimes'),
    downloads: join(shared, 'downloads'),
    mariadbData: join(root, 'data', 'mariadb'),
    config: join(root, 'config'),
    logs: join(root, 'logs'),
    backups: join(root, 'backups'),
    tmp: join(root, 'tmp'),
    www: join(root, 'www'),
    settingsFile: join(root, 'config', 'settings.json'),
    stateFile: join(root, 'config', 'state.json')
  }
  for (const d of [p.runtimes, p.downloads, join(root, 'data'), p.config, p.logs, p.backups, p.tmp, p.www]) mkdirSync(d, { recursive: true })
  return p
}

describe('MariaDB lifecycle (real binaries)', () => {
  rmSync(root, { recursive: true, force: true })
  const stack = new Stack(paths())
  stack.updateSettings({ ...stack.store.settings, mariadbPort: 3317, backup: { ...stack.store.settings.backup, beforeStop: false } })

  afterAll(async () => {
    await stack.shutdown()
  })

  it('installs a verified MariaDB and PHP', async () => {
    await stack.install('mariadb')
    await stack.install('php')
    const names = stack.runtimes.list().map((r) => r.component)
    expect(names).toContain('mariadb')
    expect(names).toContain('php')
  }, 600000)

  it('starts, stores data, backs up, restores and stops gracefully', async () => {
    await stack.startService('mariadb')
    expect(stack.mariadb.status.state).toBe('running')
    const tools = mariaTools(stack.runtimes.active('mariadb')!.dir)
    const conn = stack.mariadb.connArgs()
    const sql = "CREATE DATABASE shop; CREATE TABLE shop.items (id INT PRIMARY KEY, name VARCHAR(50)); INSERT INTO shop.items VALUES (1,'سلام'),(2,'tea');"
    expect((await run(tools.client, [...conn, '--default-character-set=utf8mb4', '-e', sql])).code).toBe(0)

    const backup = await stack.backup('manual')
    expect(backup.ok).toBe(true)
    expect(backup.files.map((f) => f.database)).toContain('shop')

    await stack.restore(backup.id, 'shop', 'shop_copy')
    const r = await run(tools.client, [...conn, '--default-character-set=utf8mb4', '-N', '-e', 'SELECT name FROM shop_copy.items ORDER BY id'])
    expect(r.stdout.trim().split(/\r?\n/)).toEqual(['سلام', 'tea'])

    const report = await stack.health()
    expect(report.tables.length).toBeGreaterThan(0)
    expect(report.tables.every((t) => t.ok)).toBe(true)

    await stack.stopService('mariadb')
    expect(stack.mariadb.status.state).toBe('stopped')
    expect(stack.store.state.lastSessionClean).toBe(true)
    expect(readFileSync(stack.mariadb.errorLog, 'utf8')).toMatch(/Shutdown complete/)

    await stack.startService('mariadb')
    const log = readFileSync(stack.mariadb.errorLog, 'utf8')
    const lastStart = log.slice(log.lastIndexOf('Starting MariaDB'))
    expect(lastStart).not.toMatch(/crash recovery|marked as crashed|\[ERROR\]/)
    await stack.stopService('mariadb')
  }, 600000)
})
