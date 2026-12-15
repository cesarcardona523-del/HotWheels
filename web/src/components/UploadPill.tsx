import { Check, ImageUp, RotateCcw, TriangleAlert } from 'lucide-react'

export type UploadState =
  | { phase: 'working'; label: string; pct: number; thumb?: string }
  | { phase: 'done'; label: string }
  | { phase: 'error'; label: string }

/**
 * Píldora de progreso sobre la foto: muestra la miniatura y el avance real; al terminar se
 * encoge a "✓ …" con un destello de partículas; si falla se pone roja, tiembla y ofrece reintentar.
 */
export function UploadPill({ state, onRetry }: { state: UploadState; onRetry?: () => void }) {
  const working = state.phase === 'working'
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center" role="status" aria-live="polite">
      <div
        key={state.phase}
        className={`pointer-events-auto relative flex items-center gap-2 overflow-hidden rounded-full border px-2 py-1.5 text-sm font-semibold shadow-lg backdrop-blur-md
          ${working ? 'animate-pill-in w-[min(18rem,90%)] border-line bg-surface/90 text-ink' : ''}
          ${state.phase === 'done' ? 'animate-pill-done border-ok/60 bg-ok text-white' : ''}
          ${state.phase === 'error' ? 'animate-shake border-danger/60 bg-danger text-white' : ''}`}
      >
        {working && (
          <>
            {/* barra de avance de fondo */}
            <span className="absolute inset-y-0 left-0 bg-orange/20 transition-[width] duration-300 ease-out" style={{ width: `${state.pct}%` }} aria-hidden />
            {state.thumb
              ? <img src={state.thumb} alt="" className="relative h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-orange/60" referrerPolicy="no-referrer" />
              : <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange/15 text-orange"><ImageUp size={16} /></span>}
            <span className="relative min-w-0 flex-1 truncate">{state.label}</span>
            <span className="relative pr-2 font-display tabular-nums text-orange">{Math.round(state.pct)}%</span>
          </>
        )}
        {state.phase === 'done' && (
          <>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20"><Check size={16} strokeWidth={3} /></span>
            <span className="pr-2">{state.label}</span>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="animate-spark absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-orange-soft"
                style={{ ['--a' as string]: `${i * 60}deg` }} aria-hidden />
            ))}
          </>
        )}
        {state.phase === 'error' && (
          <>
            <TriangleAlert size={16} className="ml-1" />
            <span className="max-w-52 truncate">{state.label}</span>
            {onRetry && (
              <button type="button" onClick={onRetry} className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5">
                <RotateCcw size={14} /> Reintentar
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
