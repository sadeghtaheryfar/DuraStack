import type { StackPilotApi } from '../shared/api'

declare global {
  interface Window {
    stackpilot: StackPilotApi
  }
}

export {}
