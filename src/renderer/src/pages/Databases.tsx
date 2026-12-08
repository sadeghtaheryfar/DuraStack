import { useCallback, useEffect, useState } from 'react'
import { Archive, Database, RefreshCw } from 'lucide-react'
import type { DatabaseInfo } from '@shared/types'
import { useApp } from '../lib/store'
import { bytes } from '../lib/format'
import { Button, Card, Empty, PageHeader } from '../components/ui'

export function Databases(): React.JSX.Element {
  const { state, act } = useApp()
  const [dbs, setDbs] = useState<DatabaseInfo[]>()
  const [busy, setBusy] = useState(false)
  const up = state?.services.find((s) => s.id === 'mariadb')?.state === 'running'

  const load = useCallback(async () => {
    setBusy(true)
    setDbs(await act(() => window.stackpilot.databases()))
    setBusy(false)
  }, [act])

  useEffect(() => {
    if (!up) return
    let live = true
    window.stackpilot
      .databases()
      .then((d) => live && setDbs(d))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [up])

  const total = dbs?.reduce((a, d) => a + d.bytes, 0) ?? 0

  return (
    <>
      <PageHeader
        title="Databases"
        subtitle={up ? `${dbs?.length ?? 0} databases · ${bytes(total)}` : 'Start MariaDB to see your databases.'}
        actions={
          <>
            <Button disabled={!up} loading={busy} onClick={() => void load()} icon={<RefreshCw className="size-4" />}>
              Refresh
            </Button>
            <Button variant="primary" disabled={!up} onClick={() => void act(() => window.stackpilot.backup(), 'Backup created')} icon={<Archive className="size-4" />}>
              Back up all
            </Button>
          </>
        }
      />
      <Card>
        {!up || !dbs?.length ? (
          <Empty
            icon={<Database className="size-6" />}
            title={up ? 'No databases yet' : 'MariaDB is stopped'}
            text={up ? 'Create one from your app, your migrations or any MySQL client on the configured port.' : 'Start MariaDB from the dashboard to manage databases.'}
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase dark:border-white/[0.06]">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 text-right font-medium">Tables</th>
                <th className="px-5 py-3 text-right font-medium">Size</th>
                <th className="px-5 py-3 font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {dbs.map((d) => (
                <tr key={d.name} className="border-b border-slate-100 last:border-0 dark:border-white/[0.04]">
                  <td className="selectable px-5 py-3 font-medium text-slate-900 dark:text-white">{d.name}</td>
                  <td className="px-5 py-3 text-right font-mono">{d.tables}</td>
                  <td className="px-5 py-3 text-right font-mono">{bytes(d.bytes)}</td>
                  <td className="px-5 py-3">
                    <div className="h-1.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${total ? (d.bytes / total) * 100 : 0}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <p className="mt-4 text-xs text-slate-500">
        Connect with host <code className="selectable">127.0.0.1</code>, port <code className="selectable">{state?.settings.mariadbPort}</code>, user{' '}
        <code>root</code> and an empty password. The server only listens on localhost.
      </p>
    </>
  )
}
