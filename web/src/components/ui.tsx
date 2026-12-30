import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { errorMessage } from '../lib/supabase'
import { useLargeTitle } from '../lib/largeTitle'

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-orange" />
      {label}
    </div>
  )
}

/** Esqueleto de la cuadrícula de tarjetas mientras carga. */
export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Cargando">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="skeleton aspect-[4/3] rounded-none" />
          <div className="space-y-2 p-3"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-1/2" /></div>
        </div>
      ))}
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="card border-danger/40 p-4 text-sm" role="alert">
      <p className="flex items-center gap-2 font-semibold text-danger"><AlertTriangle size={18} /> No se pudo completar</p>
      <p className="mt-1 text-muted">{errorMessage(error)}</p>
      {onRetry && <button className="btn btn-secondary mt-3" onClick={onRetry}>Reintentar</button>}
    </div>
  )
}

function Garage() {
  return (
    <svg viewBox="0 0 160 96" className="h-24 w-40" aria-hidden>
      <path d="M8 40 80 8l72 32v52H8z" fill="none" stroke="var(--line)" strokeWidth="3" strokeLinejoin="round" />
      <rect x="30" y="44" width="100" height="48" rx="3" fill="var(--surface2)" stroke="var(--line)" strokeWidth="2" />
      {[54, 64, 74].map((y) => <line key={y} x1="30" x2="130" y1={y} y2={y} stroke="var(--line)" strokeWidth="2" />)}
      <path d="M52 88c3-6 9-9 17-9h12l8 5h10c3 0 5 2 5 4z" fill="var(--orange)" opacity=".9" />
      <circle cx="62" cy="89" r="4" fill="var(--bg)" stroke="var(--orange)" strokeWidth="2" />
      <circle cx="96" cy="89" r="4" fill="var(--bg)" stroke="var(--orange)" strokeWidth="2" />
    </svg>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex animate-rise flex-col items-center gap-3 px-6 py-10 text-center">
      <Garage />
      <h2 className="text-xl font-bold">{title}</h2>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, right, kicker }: { title: string; right?: ReactNode; kicker?: string }) {
  const ref = useLargeTitle(title)
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        {kicker && <p className="font-display text-sm text-muted">{kicker}</p>}
        <h1 ref={ref} className="text-[34px] font-bold leading-[1.15]">{title}</h1>
      </div>
      {right}
    </div>
  )
}

export function Badge({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'orange' | 'blue' }) {
  const cls = {
    muted: 'bg-surface2 text-muted border-transparent',
    orange: 'bg-orange/12 text-orange border-transparent',
    blue: 'bg-blue/12 text-blue border-transparent',
  }[tone]
  return <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>
}
