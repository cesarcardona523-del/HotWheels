import type { Rarity } from '../lib/visual'
import { colorHex } from '../lib/visual'

const STYLE: Record<Rarity, { label: string; long: string; cls: string }> = {
  sth: {
    label: 'STH', long: 'Super Treasure Hunt',
    cls: 'text-amber-950 border-amber-300 bg-[linear-gradient(110deg,#f59e0b,#fef08a,#f59e0b,#fbbf24)] bg-[length:200%_100%] animate-shimmer',
  },
  th: { label: 'TH', long: 'Treasure Hunt', cls: 'text-emerald-900 border-emerald-500 bg-[linear-gradient(135deg,#e2e8f0,#cbd5e1)]' },
  zamac: { label: 'ZAMAC', long: 'Zamac', cls: 'text-slate-800 border-slate-300 bg-[linear-gradient(135deg,#94a3b8,#e2e8f0,#94a3b8)]' },
  premium: { label: 'PREMIUM', long: 'Premium', cls: 'text-amber-300 border-amber-400/70 bg-[#0b0f17]' },
  mainline: { label: 'MAINLINE', long: 'Mainline', cls: 'text-muted border-line bg-surface2' },
}

export function RarityBadge({ r, long = false }: { r: Rarity; long?: boolean }) {
  const s = STYLE[r]
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wider ${s.cls}`}>
      {r === 'th' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />}
      {long ? s.long : s.label}
    </span>
  )
}

export function ColorDot({ color, className = 'h-3 w-3' }: { color: string | null | undefined; className?: string }) {
  const hex = colorHex(color)
  if (!hex) return null
  return <span className={`inline-block shrink-0 rounded-full ring-1 ring-black/20 ring-offset-1 ring-offset-surface ${className}`} style={{ background: hex }} aria-hidden />
}
