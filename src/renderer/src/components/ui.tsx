import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import type { ServiceState, Severity } from '@shared/types'

const cx = (...c: (string | false | undefined)[]): string => c.filter(Boolean).join(' ')

export function Card({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return (
    <div
      className={cx(
        'rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm backdrop-blur dark:border-white/[0.07] dark:bg-white/[0.035]',
        className
      )}
    >
      {children}
    </div>
  )
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'secondary',
  loading,
  icon,
  children,
  className,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; icon?: ReactNode }): React.JSX.Element {
  const styles: Record<Variant, string> = {
    primary:
      'bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-md shadow-brand-500/25 hover:brightness-110',
    secondary:
      'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10',
    ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
    danger: 'border border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300'
  }
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        className
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

const stateStyle: Record<ServiceState, { dot: string; text: string; label: string }> = {
  running: { dot: 'bg-emerald-400 shadow-[0_0_12px] shadow-emerald-400/70', text: 'text-emerald-600 dark:text-emerald-300', label: 'Running' },
  starting: { dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600 dark:text-amber-300', label: 'Starting' },
  stopping: { dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600 dark:text-amber-300', label: 'Stopping' },
  stopped: { dot: 'bg-slate-400', text: 'text-slate-500 dark:text-slate-400', label: 'Stopped' },
  error: { dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-300', label: 'Error' }
}

export function StatusPill({ state }: { state: ServiceState }): React.JSX.Element {
  const s = stateStyle[state]
  return (
    <span className={cx('inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase', s.text)}>
      <span className={cx('size-2 rounded-full', s.dot)} />
      {s.label}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: Severity }): React.JSX.Element {
  const map: Record<Severity, string> = {
    critical: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    info: 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
  }
  return <span className={cx('rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase', map[severity])}>{severity}</span>
}

export function PageHeader({
  title,
  subtitle,
  actions
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}): React.JSX.Element {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-500/10 text-brand-500">{icon}</div>
      <h3 className="font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }): React.JSX.Element {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-100'

export { cx }
