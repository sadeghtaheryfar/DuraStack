import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import type { Settings } from '@shared/types'

export const settingsSchema = z.object({
  mariadbPort: z.number().int().min(1).max(65535).default(3307),
  apachePort: z.number().int().min(1).max(65535).default(8080),
  mariadbSeries: z.string().regex(/^\d+\.\d+$/).default('11.4'),
  phpSeries: z.string().regex(/^\d+\.\d+$/).default('8.4'),
  documentRoot: z.string().default(''),
  startOnLaunch: z.boolean().default(false),
  stopTimeoutSec: z.number().int().min(10).max(600).default(60),
  theme: z.enum(['dark', 'light']).default('dark'),
  backup: z
    .object({
      enabled: z.boolean().default(true),
      hour: z.number().int().min(0).max(23).default(3),
      keepDaily: z.number().int().min(1).max(60).default(7),
      keepWeekly: z.number().int().min(0).max(52).default(4),
      beforeStop: z.boolean().default(true)
    })
    .default({ enabled: true, hour: 3, keepDaily: 7, keepWeekly: 4, beforeStop: true })
})

const stateSchema = z.object({
  lastSessionClean: z.boolean().default(true),
  mariadbRunningSince: z.number().nullable().default(null),
  active: z.record(z.string(), z.string()).default({})
})

export type PersistedState = z.infer<typeof stateSchema>

function readJson(file: string): unknown {
  if (!existsSync(file)) return {}
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return {}
  }
}

function writeJsonAtomic(file: string, value: unknown): void {
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(value, null, 2))
  renameSync(tmp, file)
}

export class Store {
  settings: Settings
  state: PersistedState

  constructor(
    private settingsFile: string,
    private stateFile: string,
    defaultDocRoot: string
  ) {
    const parsed = settingsSchema.safeParse(readJson(settingsFile))
    this.settings = parsed.success ? parsed.data : settingsSchema.parse({})
    if (!this.settings.documentRoot) this.settings.documentRoot = defaultDocRoot
    const st = stateSchema.safeParse(readJson(stateFile))
    this.state = st.success ? st.data : stateSchema.parse({})
    this.saveSettings()
  }

  updateSettings(next: Settings): Settings {
    this.settings = settingsSchema.parse(next)
    this.saveSettings()
    return this.settings
  }

  patchState(patch: Partial<PersistedState>): void {
    this.state = { ...this.state, ...patch }
    writeJsonAtomic(this.stateFile, this.state)
  }

  private saveSettings(): void {
    writeJsonAtomic(this.settingsFile, this.settings)
  }
}
