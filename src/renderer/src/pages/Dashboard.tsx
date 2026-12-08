import { useState } from 'react'
import {
  AlertTriangle,
  Copy,
  Database,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Play,
  Radar,
  ShieldCheck,
  Square,
  Upload
} from 'lucide-react'
import type { PreflightResult } from '@shared/api'
import type { ComponentId, PortCheck, ServiceStatus } from '@shared/types'
import { useApp } from '../lib/store'
import { since, bytes } from '../lib/format'
import { Button, Card, PageHeader, StatusPill, cx } from '../components/ui'
import type { Page } from '../App'

const RUNTIMES: { id: ComponentId; name: string; desc: string }[] = [
  { id: 'mariadb', name: 'MariaDB', desc: 'Database server (LTS series)' },
  { id: 'php', name: 'PHP', desc: 'Thread-safe build for Apache' },
  { id: 'apache', name: 'Apache httpd', desc: 'Web server from Apache Lounge' }
]

function ServiceCard({ s, busy, onToggle }: { s: ServiceStatus; busy: boolean; onToggle: () => void }): React.JSX.Element {
  const up = s.state === 'running'
  const transitional = s.state === 'starting' || s.state === 'stopping'
  const Icon = s.id === 'mariadb' ? Database : Globe
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className={cx(
              'grid size-11 place-items-center rounded-xl',
              up ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/10 text-slate-400'
            )}
          >
            <Icon className="size-5" />
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-white">{s.id === 'mariadb' ? 'MariaDB' : 'Apache + PHP'}</div>
            <div className="text-xs text-slate-500">{s.version ?? 'Not started yet'}</div>
          </div>
        </div>
        <StatusPill state={s.state} />
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
        {[
          ['Port', String(s.port)],
          ['PID', s.pid ? String(s.pid) : '—'],
          ['Uptime', up ? since(s.startedAt) : '—']
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-slate-100/80 px-3 py-2 dark:bg-white/[0.04]">
            <dt className="text-[11px] tracking-wide text-slate-500 uppercase">{k}</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-100">{v}</dd>
          </div>
        ))}
      </dl>
      {s.message && (
        <p className="selectable mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
          {s.message}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <Button
          variant={up ? 'danger' : 'primary'}
          loading={busy || transitional}
          onClick={onToggle}
          icon={up ? <Square className="size-4" /> : <Play className="size-4" />}
          className="flex-1"
        >
          {up ? (s.id === 'mariadb' ? 'Stop safely' : 'Stop') : 'Start'}
        </Button>
        {s.id === 'apache' && up && (
          <Button onClick={() => void window.stackpilot.openExternal(`http://localhost:${s.port}/`)} icon={<ExternalLink className="size-4" />}>
            Open
          </Button>
        )}
      </div>
    </Card>
  )
}

function PortRow({ label, c, suggestion }: { label: string; c: PortCheck; suggestion: number }): React.JSX.Element {
  const { act } = useApp()
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-white/[0.06]">
      <div className="flex items-center justify-between">
        <span className="font-medium">
          {label} <span className="font-mono text-slate-500">:{c.port}</span>
        </span>
        <span className={cx('text-xs font-semibold', c.free ? 'text-emerald-500' : 'text-rose-500')}>
          {c.free ? 'Available' : 'Blocked'}
        </span>
      </div>
      {!c.free && (
        <div className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
          {c.exclusion && (
            <p>
              Windows reserved ports {c.exclusion.start}-{c.exclusion.end} (Hyper-V / WSL / Docker). Switch to port{' '}
              <b>{suggestion}</b>, or reserve this port as administrator:
            </p>
          )}
          {c.owner && (
            <p>
              Used by <b>{c.owner.name ?? 'another process'}</b> (PID {c.owner.pid}). Free port suggestion: <b>{suggestion}</b>.
            </p>
          )}
          {c.adminFix && (
            <div className="relative rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
              <pre className="whitespace-pre-wrap">{c.adminFix.join('\n')}</pre>
              <button
                className="absolute top-2 right-2 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                onClick={() => void act(() => window.stackpilot.copy(c.adminFix!.join('\r\n')), 'Copied. Paste into an Administrator terminal.')}
                aria-label="Copy commands"
              >
                <Copy className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function Dashboard({ go }: { go: (p: Page) => void }): React.JSX.Element {
  const { state, progress, act } = useApp()
  const [busy, setBusy] = useState<string>()
  const [pre, setPre] = useState<PreflightResult>()
  if (!state) return <></>
  const [maria, apache] = state.services as [ServiceStatus, ServiceStatus]
  const installed = (id: ComponentId) => state.installed.find((r) => r.component === id)
  const ready = RUNTIMES.every((r) => installed(r.id))
  const anyUp = state.services.some((s) => s.state === 'running')

  const run = async (key: string, fn: () => Promise<unknown>, ok?: string): Promise<void> => {
    setBusy(key)
    await act(fn, ok)
    setBusy(undefined)
  }

  const toggle = (s: ServiceStatus): Promise<void> =>
    s.state === 'running'
      ? run(s.id, () => window.stackpilot.stop(s.id), `${s.id === 'mariadb' ? 'MariaDB' : 'Apache'} stopped`)
      : run(s.id, () => window.stackpilot.start(s.id), `${s.id === 'mariadb' ? 'MariaDB' : 'Apache'} is running`)

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Your local stack, protected against crashes, port conflicts and data loss."
        actions={
          <>
            <Button onClick={() => void window.stackpilot.openPath('www')} icon={<FolderOpen className="size-4" />}>
              Projects folder
            </Button>
            {anyUp ? (
              <Button variant="danger" loading={busy === 'all'} onClick={() => void run('all', () => window.stackpilot.stopAll(), 'All services stopped safely')} icon={<Square className="size-4" />}>
                Stop all
              </Button>
            ) : (
              <Button variant="primary" disabled={!ready} loading={busy === 'all'} onClick={() => void run('all', () => window.stackpilot.startAll(), 'Stack is up')} icon={<Play className="size-4" />}>
                Start all
              </Button>
            )}
          </>
        }
      />

      {!state.lastSessionClean && maria.state !== 'running' && (
        <Card className="mb-6 flex items-center gap-4 border-amber-500/30 bg-amber-500/10 p-4 dark:bg-amber-500/10">
          <AlertTriangle className="size-5 shrink-0 text-amber-500" />
          <div className="flex-1 text-sm">
            <div className="font-semibold text-amber-800 dark:text-amber-200">The last session did not end cleanly</div>
            <div className="text-amber-700/80 dark:text-amber-200/70">
              MariaDB was stopped by a crash, power loss or a forced kill. Start it and run a health check.
            </div>
          </div>
          <Button onClick={() => go('health')} icon={<ShieldCheck className="size-4" />}>
            Health check
          </Button>
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <ServiceCard s={maria} busy={busy === 'mariadb'} onToggle={() => void toggle(maria)} />
        <ServiceCard s={apache} busy={busy === 'apache'} onToggle={() => void toggle(apache)} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">Runtimes</h2>
              <p className="text-xs text-slate-500">Official builds, verified with SHA-256 before use.</p>
            </div>
          </div>
          <div className="space-y-3">
            {RUNTIMES.map((r) => {
              const inst = installed(r.id)
              const p = progress[r.id]
              const active = p && p.phase !== 'done' && p.phase !== 'error'
              const pct = p && p.total ? Math.round((p.received / p.total) * 100) : 0
              return (
                <div key={r.id} className="rounded-xl border border-slate-200 p-4 dark:border-white/[0.06]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium">
                        {r.name} {inst && <span className="ml-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-xs text-emerald-600 dark:text-emerald-300">{inst.version}</span>}
                      </div>
                      <div className="text-xs text-slate-500">{r.desc}</div>
                    </div>
                    <div className="flex gap-2">
                      {!inst && r.id === 'apache' && (
                        <Button variant="ghost" onClick={() => void act(() => window.stackpilot.importArchive('apache'), 'Apache imported and verified')} icon={<Upload className="size-4" />}>
                          Import ZIP
                        </Button>
                      )}
                      <Button
                        variant={inst ? 'secondary' : 'primary'}
                        loading={active}
                        onClick={() => void act(() => window.stackpilot.install(r.id), `${r.name} is ready`)}
                        icon={<Download className="size-4" />}
                      >
                        {inst ? 'Update' : 'Install'}
                      </Button>
                    </div>
                  </div>
                  {active && (
                    <div className="mt-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div
                          className={cx('h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-glow transition-all', !p.total && 'w-1/3 animate-pulse')}
                          style={p.total ? { width: `${pct}%` } : undefined}
                        />
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500 capitalize">
                        {p.phase} {p.version ?? ''} {p.total ? `· ${bytes(p.received)} / ${bytes(p.total)}` : ''}
                      </div>
                    </div>
                  )}
                  {p?.phase === 'error' && (
                    <p className="selectable mt-2 text-xs text-rose-500">
                      {p.message}
                      {r.id === 'apache' && (
                        <>
                          {' '}
                          <button className="underline" onClick={() => void window.stackpilot.openExternal('https://www.apachelounge.com/download/')}>
                            Download it in your browser
                          </button>{' '}
                          and use Import ZIP. It is still verified against the official checksum.
                        </>
                      )}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">Port preflight</h2>
              <p className="text-xs text-slate-500">Detects Hyper-V / WSL port reservations.</p>
            </div>
            <Button loading={busy === 'pre'} onClick={() => void run('pre', async () => setPre(await window.stackpilot.preflight()))} icon={<Radar className="size-4" />}>
              Check
            </Button>
          </div>
          {pre ? (
            <div className="space-y-3">
              <PortRow label="MariaDB" c={pre.mariadb} suggestion={pre.suggestions.mariadb} />
              <PortRow label="Apache" c={pre.apache} suggestion={pre.suggestions.apache} />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Run a check before starting to catch blocked ports. StackPilot also checks automatically on every start.
            </p>
          )}
        </Card>
      </div>
    </>
  )
}
