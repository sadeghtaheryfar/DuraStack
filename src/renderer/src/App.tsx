import { useState } from 'react'
import { Activity, Archive, Database, LayoutDashboard, Moon, ScrollText, Settings as SettingsIcon, Sun, UserRound, X } from 'lucide-react'
import { AppProvider, useApp } from './lib/store'
import { cx } from './components/ui'
import { Dashboard } from './pages/Dashboard'
import { Databases } from './pages/Databases'
import { Backups } from './pages/Backups'
import { Logs } from './pages/Logs'
import { Health } from './pages/Health'
import { SettingsPage } from './pages/Settings'
import { Developer } from './pages/Developer'

export type Page = 'dashboard' | 'databases' | 'backups' | 'logs' | 'health' | 'settings' | 'developer'

const NAV: { id: Page; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'databases', label: 'Databases', icon: Database },
  { id: 'backups', label: 'Backups', icon: Archive },
  { id: 'logs', label: 'Logs', icon: ScrollText },
  { id: 'health', label: 'Health', icon: Activity },
  { id: 'settings', label: 'Settings', icon: SettingsIcon }
]

function Shell(): React.JSX.Element {
  const { state, toasts, dismiss, act } = useApp()
  const [page, setPage] = useState<Page>('dashboard')
  const running = state?.services.filter((s) => s.state === 'running').length ?? 0

  const toggleTheme = (): void => {
    if (!state) return
    const theme = state.settings.theme === 'dark' ? 'light' : 'dark'
    void act(() => window.stackpilot.saveSettings({ ...state.settings, theme }))
  }

  const view: Record<Page, React.JSX.Element> = {
    dashboard: <Dashboard go={setPage} />,
    databases: <Databases />,
    backups: <Backups />,
    logs: <Logs />,
    health: <Health />,
    settings: <SettingsPage key={JSON.stringify(state?.settings)} />,
    developer: <Developer />
  }

  return (
    <div className="flex h-full bg-slate-50 text-slate-800 dark:bg-[#0a0e1a] dark:text-slate-200">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white/70 px-3 py-5 backdrop-blur dark:border-white/[0.06] dark:bg-black/20">
        <div className="mb-8 flex items-center gap-3 px-2">
          <img src="./icon.png" alt="" className="size-9 rounded-xl" />
          <div>
            <div className="font-semibold tracking-tight text-slate-900 dark:text-white">StackPilot</div>
            <div className="text-[11px] text-slate-500">
              {running}/{state?.services.length ?? 2} services running
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={cx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                page === id
                  ? 'bg-brand-500/10 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200'
              )}
            >
              <Icon className="size-4.5" />
              {label}
            </button>
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t border-slate-200 pt-3 dark:border-white/[0.06]">
          <button
            onClick={() => setPage('developer')}
            className={cx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              page === 'developer'
                ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5'
            )}
          >
            <UserRound className="size-4.5" />
            Developer
          </button>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
          >
            {state?.settings.theme === 'light' ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
            {state?.settings.theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
        </div>
      </aside>
      <main className="bg-app relative flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">{state ? view[page] : null}</div>
      </main>
      <div className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-96 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              'pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur',
              t.kind === 'error' && 'border-rose-500/30 bg-rose-50 text-rose-700 dark:bg-rose-950/80 dark:text-rose-200',
              t.kind === 'success' && 'border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-200',
              t.kind === 'info' && 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-slate-900/90 dark:text-slate-200'
            )}
          >
            <span className="selectable flex-1 break-words">{t.text}</span>
            <button onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function App(): React.JSX.Element {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
