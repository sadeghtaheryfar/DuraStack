import type { DuraStackApi } from '../shared/api'

declare global {
  interface Window {
    durastack: DuraStackApi
  }
}

export {}
