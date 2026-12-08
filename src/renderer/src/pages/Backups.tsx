import { useEffect, useState } from 'react'
import { Archive, CheckCircle2, FolderOpen, RotateCcw, Trash2, XCircle } from 'lucide-react'
import type { BackupProgress } from '@shared/api'
import type { BackupEntry, BackupFile } from '@shared/types'
import { useApp } from '../lib/store'
import { bytes, dateTime } from '../lib/format'
import { Button, Card, Empty, Field, PageHeader, inputClass } from '../components/ui'

function RestoreDialog({ entry, file, onClose }: { entry: BackupEntry; file: BackupFile; onClose: () => void }): React.JSX.Element {
  const { act } = useApp()
  const [target, setTarget] = useState(file.database)
  const [busy, setBusy] = useState(false)
  const valid = /^[A-Za-z0-9_$-]{1,64}$/.test(target)
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <Card className="w-[440px] p-6 dark:bg-slate-900" >
        <div onClick={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Restore {file.database}</h3>
          <p className="mt-1 text-sm text-slate-500">
            From the backup taken {dateTime(entry.createdAt)}. Restoring into an existing database overwrites tables with the same name.
          </p>
          <div className="mt-5">
            <Field label="Target database" hint="Use a new name to restore side by side and compare.">
              <input className={inputClass} value={target} onChange={(e) => setTarget(e.target.value)} />
            </Field>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!valid}
              loading={busy}
              onClick={async () => {
                setBusy(true)
                const ok = await act(() => window.stackpilot.restore(entry.id, file.database, target), `Restored into ${target}`)
                setBusy(false)
                if (ok !== undefined) onClose()
              }}
              icon={<RotateCcw className="size-4" />}
            >
              Restore
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

export function Backups(): React.JSX.Element {
  const { state, act } = useApp()
  const [list, setList] = useState<BackupEntry[]>([])
  const [prog, setProg] = useState<BackupProgress>()
  const [busy, setBusy] = useState(false)
  const [restore, setRestore] = useState<{ entry: BackupEntry; file: BackupFile }>()
  const up = state?.services.find((s) => s.id === 'mariadb')?.state === 'running'
  const b = state?.settings.backup

  useEffect(() => {
    void window.stackpilot.backups().then(setList)
    const offs = [window.stackpilot.on('backups', setList), window.stackpilot.on('backup-progress', setProg)]
    return () => offs.forEach((o) => o())
  }, [])

  return (
    <>
      <PageHeader
        title="Backups"
        subtitle={
          b?.enabled
            ? `Daily at ${String(b.hour).padStart(2, '0')}:00 and before every stop. Keeps ${b.keepDaily} daily and ${b.keepWeekly} weekly.`
            : 'Automatic backups are off. Turn them on in Settings.'
        }
        actions={
          <>
            <Button onClick={() => void window.stackpilot.openPath('backups')} icon={<FolderOpen className="size-4" />}>
              Open folder
            </Button>
            <Button
              variant="primary"
              disabled={!up}
              loading={busy}
              onClick={async () => {
                setBusy(true)
                await act(() => window.stackpilot.backup(), 'Backup created')
                setBusy(false)
                setProg(undefined)
              }}
              icon={<Archive className="size-4" />}
            >
              Back up now
            </Button>
          </>
        }
      />
      {busy && prog && (
        <Card className="mb-4 p-4 text-sm">
          Dumping <b>{prog.db}</b> ({prog.i + 1}/{prog.n})
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${((prog.i + 1) / prog.n) * 100}%` }} />
          </div>
        </Card>
      )}
      {list.length === 0 ? (
        <Card>
          <Empty
            icon={<Archive className="size-6" />}
            title="No backups yet"
            text="Each backup is a gzip SQL dump per database, taken with --single-transaction so your apps keep running."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((e) => (
            <Card key={e.id} className="p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {e.ok ? <CheckCircle2 className="size-5 text-emerald-500" /> : <XCircle className="size-5 text-rose-500" />}
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{dateTime(e.createdAt)}</div>
                    <div className="text-xs text-slate-500">
                      {e.reason} · {e.files.length} databases · {bytes(e.files.reduce((a, f) => a + f.bytes, 0))}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" onClick={() => void act(async () => {
                  await window.stackpilot.deleteBackup(e.id)
                  setList(await window.stackpilot.backups())
                }, 'Backup deleted')} icon={<Trash2 className="size-4" />} aria-label="Delete backup" />
              </div>
              {e.error && <p className="selectable mt-3 text-xs text-rose-500">{e.error}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {e.files.map((f) => (
                  <button
                    key={f.file}
                    disabled={!up}
                    onClick={() => setRestore({ entry: e, file: f })}
                    className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs hover:border-brand-500 hover:text-brand-600 disabled:opacity-50 dark:border-white/10 dark:hover:text-brand-400"
                    title={up ? 'Restore this database' : 'Start MariaDB to restore'}
                  >
                    <RotateCcw className="size-3.5 opacity-50 group-hover:opacity-100" />
                    {f.database}
                    <span className="text-slate-400">{bytes(f.bytes)}</span>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      {restore && <RestoreDialog entry={restore.entry} file={restore.file} onClose={() => setRestore(undefined)} />}
    </>
  )
}
