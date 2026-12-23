import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { AlertTriangle, Inbox, Loader2, Search, X } from 'lucide-react'
import { cx } from '../utils/format'

/* ---------- Buttons ---------- */
type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'logout' | 'success'
const variants: Record<Variant, string> = {
  primary: 'bg-gold-400 text-ink-950 hover:bg-gold-300 font-bold',
  outline: 'border-2 border-ink-500 text-gold-400 hover:border-gold-400 hover:bg-ink-700 font-semibold',
  ghost: 'text-mute hover:bg-ink-700 hover:text-white',
  danger: 'bg-brand-red text-white hover:bg-red-500 font-bold',
  logout: 'bg-logout text-white hover:bg-pink-400 font-bold',
  success: 'bg-emerald-500 text-ink-950 hover:bg-emerald-400 font-bold',
}
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  icon?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}
export function Button({ variant = 'primary', loading, icon, size = 'md', className, children, disabled, ...p }: BtnProps) {
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-6 py-3.5 text-base',
        variants[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

/* ---------- Form controls ---------- */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-mute">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1.5 block text-xs font-medium text-red-400">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  )
}
const control = (invalid?: boolean) =>
  cx(
    'w-full rounded-xl border-2 bg-ink-950 px-3.5 py-2.5 text-sm text-white placeholder:text-ink-500 transition-colors',
    invalid ? 'border-red-500/70' : 'border-ink-600 hover:border-ink-500 focus:border-gold-400',
  )
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ invalid, className, ...p }, ref) => <input ref={ref} {...p} aria-invalid={invalid} className={cx(control(invalid), className)} />,
)
export function Select({ invalid, className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...p} className={cx(control(invalid), 'appearance-none bg-[right_0.75rem_center] pr-8', className)}>{children}</select>
}
export function SearchBar({ value, onChange, placeholder = 'Search…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
    </div>
  )
}

/* ---------- Surfaces ---------- */
export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-2xl border-2 border-ink-700 bg-ink-800', className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink-700 px-5 py-3.5">
          <h2 className="text-lg font-bold tracking-wide text-gold-400">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function PageHeader({ title, description, crumb }: { title: string; description: string; crumb?: string }) {
  return (
    <div className="mb-6">
      <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-mute">Dashboard{crumb ? ` / ${crumb}` : ''}</p>
      <h1 className="text-3xl font-extrabold tracking-wide text-gold-400 sm:text-4xl">{title}</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-mute">{description}</p>
    </div>
  )
}

export function KpiCard({ label, value, hint, icon, tone = 'gold' }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone?: 'gold' | 'green' | 'blue' | 'orange' }) {
  const t = { gold: 'text-gold-400', green: 'text-emerald-400', blue: 'text-sky-400', orange: 'text-orange-400' }[tone]
  return (
    <div className="rounded-2xl border-2 border-ink-700 bg-ink-800 p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-mute">{label}</p>
        <span className={cx('rounded-lg bg-ink-700 p-2', t)}>{icon}</span>
      </div>
      <p className={cx('mt-3 font-display text-4xl font-extrabold', t)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
    </div>
  )
}

/* ---------- Badges ---------- */
type Tone = 'green' | 'yellow' | 'red' | 'gold' | 'blue' | 'orange' | 'neutral'
const tones: Record<Tone, string> = {
  green: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40',
  yellow: 'bg-yellow-400/15 text-yellow-300 ring-yellow-300/40',
  red: 'bg-red-500/15 text-red-300 ring-red-400/40',
  gold: 'bg-gold-400/15 text-gold-300 ring-gold-400/40',
  blue: 'bg-sky-500/15 text-sky-300 ring-sky-400/40',
  orange: 'bg-orange-500/15 text-orange-300 ring-orange-400/40',
  neutral: 'bg-ink-600/50 text-mute ring-ink-500/60',
}
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset', tones[tone])}>{children}</span>
}

/* ---------- Modal / confirm ---------- */
export function Modal({ open, title, onClose, children, footer, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()} style={{ animation: 'pop .15s ease-out' }}
        className={cx('max-h-[92vh] w-full overflow-auto rounded-2xl border-2 border-ink-600 bg-ink-800 shadow-2xl', wide ? 'max-w-2xl' : 'max-w-md')}>
        <header className="flex items-center justify-between border-b-2 border-ink-700 px-5 py-3.5">
          <h2 className="text-lg font-bold text-gold-400">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-mute hover:bg-ink-700 hover:text-white"><X className="size-5" /></button>
        </header>
        <div className="p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t-2 border-ink-700 px-5 py-3.5">{footer}</footer>}
      </div>
    </div>
  )
}
export function ConfirmDialog({ open, title, message, confirmLabel, danger, onConfirm, onCancel }: { open: boolean; title: string; message: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal open={open} title={title} onClose={onCancel} footer={<><Button variant="ghost" onClick={onCancel}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-sm leading-relaxed text-slate-300">{message}</p>
    </Modal>
  )
}

/* ---------- States ---------- */
export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink-600 px-6 py-12 text-center">
      <Inbox className="mb-3 size-9 text-ink-500" />
      <p className="font-display text-lg font-bold text-white">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-mute">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-mute"><Loader2 className="size-5 animate-spin text-gold-400" />{label}</div>
}
export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border-2 border-red-500/50 bg-red-500/10 p-4 text-sm text-red-200">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-400" />
      <span>{message}</span>
    </div>
  )
}

/* ---------- Data table ---------- */
export interface Column<T> { header: string; cell: (row: T) => ReactNode; className?: string }
export function DataTable<T>({ columns, rows, rowKey, rowClass, empty }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; rowClass?: (r: T) => string; empty?: ReactNode }) {
  if (!rows.length) return <>{empty ?? <EmptyState title="No records" />}</>
  return (
    <div className="overflow-x-auto rounded-xl border-2 border-ink-700">
      <table className="w-full min-w-max text-left text-sm">
        <thead className="bg-ink-700/70">
          <tr>{columns.map((c) => <th key={c.header} className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-gold-400">{c.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-ink-700">
          {rows.map((r) => (
            <tr key={rowKey(r)} className={cx('hover:bg-ink-700/40', rowClass?.(r))}>
              {columns.map((c) => <td key={c.header} className={cx('px-4 py-3', c.className)}>{c.cell(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
