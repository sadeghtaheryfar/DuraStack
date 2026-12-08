import type {
  AppState,
  BackupEntry,
  ComponentId,
  DatabaseInfo,
  DownloadProgress,
  HealthReport,
  LogLine,
  PortCheck,
  ServiceId,
  Settings
} from './types'

export interface PreflightResult {
  mariadb: PortCheck
  apache: PortCheck
  suggestions: Record<ServiceId, number>
}

export interface BackupProgress {
  db: string
  i: number
  n: number
}

export interface StackPilotApi {
  getState(): Promise<AppState>
  install(component: ComponentId): Promise<void>
  cancelInstall(component: ComponentId): Promise<void>
  importArchive(component: ComponentId): Promise<boolean>
  start(id: ServiceId): Promise<void>
  stop(id: ServiceId): Promise<void>
  startAll(): Promise<void>
  stopAll(): Promise<void>
  preflight(): Promise<PreflightResult>
  health(): Promise<HealthReport>
  databases(): Promise<DatabaseInfo[]>
  backups(): Promise<BackupEntry[]>
  backup(): Promise<BackupEntry>
  restore(id: string, database: string, target: string): Promise<void>
  deleteBackup(id: string): Promise<void>
  saveSettings(settings: Settings): Promise<Settings>
  logTail(id: ServiceId): Promise<string>
  openPath(target: 'home' | 'www' | 'logs' | 'backups' | 'config'): Promise<void>
  openExternal(url: string): Promise<void>
  copy(text: string): Promise<void>
  on(channel: 'state', cb: (s: AppState) => void): () => void
  on(channel: 'progress', cb: (p: DownloadProgress) => void): () => void
  on(channel: 'log', cb: (l: LogLine) => void): () => void
  on(channel: 'backup-progress', cb: (p: BackupProgress) => void): () => void
  on(channel: 'backups', cb: (b: BackupEntry[]) => void): () => void
}

export const EVENT_CHANNELS = ['state', 'progress', 'log', 'backup-progress', 'backups'] as const
export type EventChannel = (typeof EVENT_CHANNELS)[number]
