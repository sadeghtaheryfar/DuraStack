import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppState, ComponentId, DownloadProgress } from '@shared/types'
import { errorMessage } from './format'

export type ToastKind = 'success' | 'error' | 'info'
export interface Toast {
  id: number
  kind: ToastKind
  text: string
}

interface Ctx {
  state?: AppState
  progress: Partial<Record<ComponentId, DownloadProgress>>
  toasts: Toast[]
  notify: (kind: ToastKind, text: string) => void
  dismiss: (id: number) => void
  act: <T>(fn: () => Promise<T>, success?: string) => Promise<T | undefined>
}

const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [state, setState] = useState<AppState>()
  const [progress, setProgress] = useState<Ctx['progress']>({})
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    void window.stackpilot.getState().then(setState)
    const offs = [
      window.stackpilot.on('state', setState),
      window.stackpilot.on('progress', (p) => setProgress((cur) => ({ ...cur, [p.component]: p })))
    ]
    return () => offs.forEach((off) => off())
  }, [])

  useEffect(() => {
    const dark = (state?.settings.theme ?? 'dark') === 'dark'
    document.documentElement.classList.toggle('dark', dark)
  }, [state?.settings.theme])

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback(
    (kind: ToastKind, text: string) => {
      const id = Date.now() + Math.random()
      setToasts((t) => [...t.slice(-3), { id, kind, text }])
      setTimeout(() => dismiss(id), kind === 'error' ? 9000 : 4000)
    },
    [dismiss]
  )
  const act = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string): Promise<T | undefined> => {
      try {
        const r = await fn()
        if (success) notify('success', success)
        return r
      } catch (err) {
        notify('error', errorMessage(err))
        return undefined
      }
    },
    [notify]
  )

  const value = useMemo(() => ({ state, progress, toasts, notify, dismiss, act }), [state, progress, toasts, notify, dismiss, act])
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp(): Ctx {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp outside provider')
  return ctx
}
