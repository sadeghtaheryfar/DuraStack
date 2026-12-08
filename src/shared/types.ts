export type ComponentId = 'mariadb' | 'php' | 'apache'
export type ServiceId = 'mariadb' | 'apache'
export type ServiceState = 'stopped' | 'starting' | 'running' | 'stopping' | 'error'
export type Severity = 'info' | 'warning' | 'critical'
export type Theme = 'dark' | 'light'

export interface RuntimeRelease {
  component: ComponentId
  version: string
  url: string
  sha256: string
  fileName: string
}

export interface InstalledRuntime {
  component: ComponentId
  version: string
  dir: string
}

export interface ServiceStatus {
  id: ServiceId
  state: ServiceState
  port: number
  pid?: number
  version?: string
  startedAt?: number
  message?: string
}

export interface PortExclusion {
  start: number
  end: number
  administered: boolean
}

export interface PortOwner {
  pid: number
  name?: string
}

export interface PortCheck {
  port: number
  free: boolean
  owner?: PortOwner
  exclusion?: PortExclusion
  adminFix?: string[]
}

export interface BackupSettings {
  enabled: boolean
  hour: number
  keepDaily: number
  keepWeekly: number
  beforeStop: boolean
}

export interface Settings {
  mariadbPort: number
  apachePort: number
  mariadbSeries: string
  phpSeries: string
  documentRoot: string
  startOnLaunch: boolean
  stopTimeoutSec: number
  theme: Theme
  backup: BackupSettings
}

export interface BackupFile {
  database: string
  file: string
  bytes: number
}

export interface BackupEntry {
  id: string
  createdAt: number
  reason: string
  ok: boolean
  files: BackupFile[]
  error?: string
}

export interface Finding {
  code: string
  severity: Severity
  title: string
  explanation: string
  fix: string
}

export interface TableCheck {
  table: string
  status: string
  ok: boolean
}

export interface HealthReport {
  checkedAt: number
  tables: TableCheck[]
  findings: Finding[]
}

export type DownloadPhase = 'resolving' | 'downloading' | 'verifying' | 'extracting' | 'done' | 'error'

export interface DownloadProgress {
  component: ComponentId
  phase: DownloadPhase
  received: number
  total: number
  version?: string
  message?: string
}

export interface LogLine {
  service: ServiceId
  line: string
  at: number
}

export interface DatabaseInfo {
  name: string
  tables: number
  bytes: number
}

export interface AppState {
  settings: Settings
  installed: InstalledRuntime[]
  services: ServiceStatus[]
  lastSessionClean: boolean
  home: string
}
