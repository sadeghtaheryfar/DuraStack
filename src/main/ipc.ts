import { clipboard, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { z } from 'zod'
import { profile, repoUrl } from '@shared/profile'
import type { Stack } from './stack'
import { settingsSchema } from './store'

const component = z.enum(['mariadb', 'php', 'apache'])
const service = z.enum(['mariadb', 'apache'])
const id = z.string().regex(/^[\w-]+$/)
const dbName = z.string().regex(/^[A-Za-z0-9_$-]{1,64}$/)
const allowedUrls = new Set([repoUrl, ...profile.links.map((l) => l.url), 'https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist', 'https://www.apachelounge.com/download/'])

export function registerIpc(stack: Stack, getWindow: () => BrowserWindow | undefined): void {
  const handle = <T extends unknown[]>(channel: string, fn: (...args: T) => unknown): void => {
    ipcMain.handle(channel, (_e, ...args) => fn(...(args as T)))
  }

  handle('state:get', () => stack.snapshot())
  handle('runtime:install', (c: unknown) => stack.install(component.parse(c)))
  handle('runtime:cancel', (c: unknown) => stack.cancelInstall(component.parse(c)))
  handle('runtime:import', async (c: unknown) => {
    const comp = component.parse(c)
    const win = getWindow()
    const opts = { title: `Import ${comp} archive`, filters: [{ name: 'ZIP archive', extensions: ['zip'] }], properties: ['openFile' as const] }
    const res = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    const file = res.filePaths[0]
    if (res.canceled || !file) return false
    await stack.importArchive(comp, file)
    return true
  })
  handle('service:start', (s: unknown) => stack.startService(service.parse(s)))
  handle('service:stop', (s: unknown) => stack.stopService(service.parse(s)))
  handle('service:startAll', () => stack.startAll())
  handle('service:stopAll', () => stack.stopAll())
  handle('preflight', () => stack.preflight())
  handle('health', () => stack.health())
  handle('db:list', () => stack.databases())
  handle('backup:list', () => stack.backups.list())
  handle('backup:create', () => stack.backup('manual'))
  handle('backup:restore', (b: unknown, d: unknown, t: unknown) => stack.restore(id.parse(b), dbName.parse(d), dbName.parse(t)))
  handle('backup:delete', (b: unknown) => {
    stack.backups.remove(id.parse(b))
    return undefined
  })
  handle('settings:save', (s: unknown) => stack.updateSettings(settingsSchema.parse(s)))
  handle('log:tail', (s: unknown) => stack.logTail(service.parse(s)))
  handle('open:path', (t: unknown) => {
    const key = z.enum(['home', 'www', 'logs', 'backups', 'config']).parse(t)
    const p = stack.paths
    const map = { home: p.home, www: stack.store.settings.documentRoot, logs: p.logs, backups: p.backups, config: p.config }
    return shell.openPath(map[key])
  })
  handle('open:external', (u: unknown) => {
    const url = z.string().url().parse(u)
    const local = /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?/.test(url)
    if (!local && !allowedUrls.has(url)) throw new Error('URL not allowed')
    return shell.openExternal(url)
  })
  handle('clipboard:copy', (t: unknown) => clipboard.writeText(z.string().max(10000).parse(t)))

  for (const channel of ['state', 'progress', 'log', 'backup-progress', 'backups']) {
    stack.on(channel, (payload: unknown) => getWindow()?.webContents.send(channel, payload))
  }
}
