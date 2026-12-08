import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { app } from 'electron'

export interface Paths {
  home: string
  runtimes: string
  downloads: string
  mariadbData: string
  config: string
  logs: string
  backups: string
  tmp: string
  www: string
  settingsFile: string
  stateFile: string
}

export function resolvePaths(): Paths {
  const home =
    process.env.STACKPILOT_HOME ??
    (app.isPackaged
      ? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'StackPilot')
      : join(app.getAppPath(), '.dev-home'))
  const p: Paths = {
    home,
    runtimes: join(home, 'runtimes'),
    downloads: join(home, 'downloads'),
    mariadbData: join(home, 'data', 'mariadb'),
    config: join(home, 'config'),
    logs: join(home, 'logs'),
    backups: join(home, 'backups'),
    tmp: join(home, 'tmp'),
    www: join(home, 'www'),
    settingsFile: join(home, 'config', 'settings.json'),
    stateFile: join(home, 'config', 'state.json')
  }
  for (const dir of [p.runtimes, p.downloads, join(home, 'data'), p.config, p.logs, p.backups, p.tmp, p.www]) {
    mkdirSync(dir, { recursive: true })
  }
  return p
}
