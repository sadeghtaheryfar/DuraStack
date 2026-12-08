import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { StackPilotApi } from '@shared/api'

const CHANNELS = new Set(['state', 'progress', 'log', 'backup-progress', 'backups'])

const invoke =
  (channel: string) =>
  (...args: unknown[]): Promise<never> =>
    ipcRenderer.invoke(channel, ...args) as Promise<never>

const api: StackPilotApi = {
  getState: invoke('state:get'),
  install: invoke('runtime:install'),
  cancelInstall: invoke('runtime:cancel'),
  importArchive: invoke('runtime:import'),
  start: invoke('service:start'),
  stop: invoke('service:stop'),
  startAll: invoke('service:startAll'),
  stopAll: invoke('service:stopAll'),
  preflight: invoke('preflight'),
  health: invoke('health'),
  databases: invoke('db:list'),
  backups: invoke('backup:list'),
  backup: invoke('backup:create'),
  restore: invoke('backup:restore'),
  deleteBackup: invoke('backup:delete'),
  saveSettings: invoke('settings:save'),
  logTail: invoke('log:tail'),
  openPath: invoke('open:path'),
  openExternal: invoke('open:external'),
  copy: invoke('clipboard:copy'),
  on: ((channel: string, cb: (payload: unknown) => void) => {
    if (!CHANNELS.has(channel)) throw new Error(`Unknown channel ${channel}`)
    const listener = (_e: IpcRendererEvent, payload: unknown): void => cb(payload)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  }) as StackPilotApi['on']
}

contextBridge.exposeInMainWorld('stackpilot', api)
