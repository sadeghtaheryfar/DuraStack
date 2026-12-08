import { useState } from 'react'
import { FolderOpen, Save } from 'lucide-react'
import type { Settings } from '@shared/types'
import { useApp } from '../lib/store'
import { Button, Card, Field, PageHeader, cx, inputClass } from '../components/ui'

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }): React.JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-3 text-sm">
      <span className={cx('relative h-6 w-11 rounded-full transition', checked ? 'bg-brand-500' : 'bg-slate-300 dark:bg-white/15')}>
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'left-5.5' : 'left-0.5')} />
      </span>
      <span className="text-slate-700 dark:text-slate-200">{label}</span>
    </button>
  )
}

export function SettingsPage(): React.JSX.Element {
  const { state, act } = useApp()
  const [s, setS] = useState<Settings | undefined>(state?.settings)
  if (!s || !state) return <></>
  const num = (v: string): number => Number(v.replace(/\D/g, '')) || 0
  const set = (patch: Partial<Settings>): void => setS({ ...s, ...patch })
  const setB = (patch: Partial<Settings['backup']>): void => setS({ ...s, backup: { ...s.backup, ...patch } })
  const running = state.services.some((x) => x.state === 'running')

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle={`Data lives in ${state.home}`}
        actions={
          <>
            <Button onClick={() => void window.stackpilot.openPath('config')} icon={<FolderOpen className="size-4" />}>
              Config folder
            </Button>
            <Button variant="primary" onClick={() => void act(() => window.stackpilot.saveSettings(s), 'Settings saved')} icon={<Save className="size-4" />}>
              Save
            </Button>
          </>
        }
      />
      {running && (
        <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-200">
          Port and runtime changes apply the next time a service starts.
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h2 className="font-semibold text-slate-900 dark:text-white">Services</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="MariaDB port">
              <input className={inputClass} value={s.mariadbPort} onChange={(e) => set({ mariadbPort: num(e.target.value) })} />
            </Field>
            <Field label="Apache port">
              <input className={inputClass} value={s.apachePort} onChange={(e) => set({ apachePort: num(e.target.value) })} />
            </Field>
            <Field label="MariaDB series" hint="11.4 is the current LTS">
              <input className={inputClass} value={s.mariadbSeries} onChange={(e) => set({ mariadbSeries: e.target.value })} />
            </Field>
            <Field label="PHP series">
              <input className={inputClass} value={s.phpSeries} onChange={(e) => set({ phpSeries: e.target.value })} />
            </Field>
          </div>
          <Field label="Document root" hint="Apache serves this folder.">
            <input className={inputClass} value={s.documentRoot} onChange={(e) => set({ documentRoot: e.target.value })} />
          </Field>
          <Field label="Graceful stop timeout (seconds)" hint="How long to wait for MariaDB to flush and exit before forcing it.">
            <input className={inputClass} value={s.stopTimeoutSec} onChange={(e) => set({ stopTimeoutSec: num(e.target.value) })} />
          </Field>
          <Toggle checked={s.startOnLaunch} onChange={(v) => set({ startOnLaunch: v })} label="Start all services when StackPilot opens" />
        </Card>
        <Card className="space-y-4 p-6">
          <h2 className="font-semibold text-slate-900 dark:text-white">Backups</h2>
          <Toggle checked={s.backup.enabled} onChange={(v) => setB({ enabled: v })} label="Daily automatic backup" />
          <Toggle checked={s.backup.beforeStop} onChange={(v) => setB({ beforeStop: v })} label="Back up before every MariaDB stop" />
          <div className="grid grid-cols-3 gap-4">
            <Field label="Hour (0-23)">
              <input className={inputClass} value={s.backup.hour} onChange={(e) => setB({ hour: Math.min(23, num(e.target.value)) })} />
            </Field>
            <Field label="Keep daily">
              <input className={inputClass} value={s.backup.keepDaily} onChange={(e) => setB({ keepDaily: num(e.target.value) })} />
            </Field>
            <Field label="Keep weekly">
              <input className={inputClass} value={s.backup.keepWeekly} onChange={(e) => setB({ keepWeekly: num(e.target.value) })} />
            </Field>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-4 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
            MariaDB is configured with <code>innodb_flush_log_at_trx_commit=1</code>, doublewrite and{' '}
            <code>aria_recover_options=BACKUP,FORCE</code>, and the buffer pool is sized from your RAM. See <code>my.ini</code> in the config folder.
          </div>
        </Card>
      </div>
    </>
  )
}
