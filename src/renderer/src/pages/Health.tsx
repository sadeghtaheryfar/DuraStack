import { useState } from 'react'
import { CheckCircle2, ShieldCheck, Stethoscope } from 'lucide-react'
import type { HealthReport } from '@shared/types'
import { useApp } from '../lib/store'
import { dateTime } from '../lib/format'
import { Button, Card, Empty, PageHeader, SeverityBadge } from '../components/ui'

export function Health(): React.JSX.Element {
  const { state, act } = useApp()
  const [report, setReport] = useState<HealthReport>()
  const [busy, setBusy] = useState(false)
  const up = state?.services.find((s) => s.id === 'mariadb')?.state === 'running'
  const bad = report?.tables.filter((t) => !t.ok) ?? []

  return (
    <>
      <PageHeader
        title="Health"
        subtitle="Checks every table and explains known MariaDB failure messages in plain language."
        actions={
          <Button
            variant="primary"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setReport(await act(() => window.stackpilot.health()))
              setBusy(false)
            }}
            icon={<Stethoscope className="size-4" />}
          >
            Run health check
          </Button>
        }
      />
      {!report ? (
        <Card>
          <Empty
            icon={<ShieldCheck className="size-6" />}
            title="No check run yet"
            text={
              up
                ? 'The check runs mariadb-check on all tables and scans the latest error log.'
                : 'MariaDB is stopped, so only the error log will be scanned. Start it for a full table check.'
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Tables checked', report.tables.length],
              ['Problems', bad.length],
              ['Log findings', report.findings.length]
            ].map(([k, v]) => (
              <Card key={k} className="p-5">
                <div className="text-xs tracking-wide text-slate-500 uppercase">{k}</div>
                <div className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">{v}</div>
              </Card>
            ))}
          </div>
          {report.findings.length === 0 && bad.length === 0 && (
            <Card className="flex items-center gap-3 p-5 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="size-5" /> Everything looks healthy. Checked {dateTime(report.checkedAt)}.
            </Card>
          )}
          {report.findings.map((f) => (
            <Card key={f.code} className="p-5">
              <div className="flex items-center gap-3">
                <SeverityBadge severity={f.severity} />
                <h3 className="font-semibold text-slate-900 dark:text-white">{f.title}</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{f.explanation}</p>
              <p className="mt-2 text-sm">
                <span className="font-medium text-slate-900 dark:text-white">Fix: </span>
                <span className="text-slate-600 dark:text-slate-300">{f.fix}</span>
              </p>
            </Card>
          ))}
          {bad.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">Tables with problems</h3>
              <ul className="space-y-2 text-sm">
                {bad.map((t) => (
                  <li key={t.table} className="selectable">
                    <span className="font-mono text-rose-500">{t.table}</span> <span className="text-slate-500">{t.status}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
