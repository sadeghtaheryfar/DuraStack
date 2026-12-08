import { useEffect, useMemo, useRef, useState } from 'react'
import { FolderOpen, RefreshCw } from 'lucide-react'
import type { ServiceId } from '@shared/types'
import { Button, Card, PageHeader, cx, inputClass } from '../components/ui'

export function Logs(): React.JSX.Element {
  const [svc, setSvc] = useState<ServiceId>('mariadb')
  const [text, setText] = useState('')
  const [filter, setFilter] = useState('')
  const box = useRef<HTMLPreElement>(null)

  const load = (s: ServiceId): void => void window.stackpilot.logTail(s).then(setText)

  useEffect(() => {
    load(svc)
    return window.stackpilot.on('log', (l) => {
      if (l.service === svc) setText((t) => `${t}${t.endsWith('\n') ? '' : '\n'}${l.line}\n`.slice(-200000))
    })
  }, [svc])

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight })
  }, [text])

  const lines = useMemo(() => {
    const all = text.split(/\r?\n/)
    return filter ? all.filter((l) => l.toLowerCase().includes(filter.toLowerCase())) : all
  }, [text, filter])

  return (
    <>
      <PageHeader
        title="Logs"
        subtitle="Live output and error logs. Errors are highlighted."
        actions={
          <>
            <Button onClick={() => load(svc)} icon={<RefreshCw className="size-4" />}>
              Reload
            </Button>
            <Button onClick={() => void window.stackpilot.openPath('logs')} icon={<FolderOpen className="size-4" />}>
              Open folder
            </Button>
          </>
        }
      />
      <div className="mb-4 flex gap-3">
        <div className="flex rounded-xl border border-slate-200 p-1 dark:border-white/10">
          {(['mariadb', 'apache'] as ServiceId[]).map((s) => (
            <button
              key={s}
              onClick={() => setSvc(s)}
              className={cx(
                'rounded-lg px-4 py-1.5 text-sm font-medium',
                svc === s ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
              )}
            >
              {s === 'mariadb' ? 'MariaDB' : 'Apache'}
            </button>
          ))}
        </div>
        <input className={cx(inputClass, 'max-w-xs')} placeholder="Filter lines…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <Card className="overflow-hidden">
        <pre ref={box} className="h-[60vh] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-300">
          {lines.map((l, i) => (
            <div
              key={i}
              className={cx(/\[ERROR\]|\berror\b/i.test(l) && 'text-rose-400', /\[Warning\]|\bwarn/i.test(l) && 'text-amber-300')}
            >
              {l || ' '}
            </div>
          ))}
        </pre>
      </Card>
    </>
  )
}
