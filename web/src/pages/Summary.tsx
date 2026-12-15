import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Download, Gem, Layers, Sparkles, Wallet } from 'lucide-react'
import { frontImage, useCars, useLines, useSignedUrls } from '../lib/data'
import { useCollection } from '../context/CollectionContext'
import { norm } from '../lib/normalize'
import { CarCard } from '../components/CarCard'
import { Empty, ErrorBox, GridSkeleton, PageHeader } from '../components/ui'

interface Row { key: string; label: string; n: number; to: string }

function countBy<T>(items: T[], key: (t: T) => string | null | undefined, to: (k: string) => string, label?: (k: string) => string): Row[] {
  const m = new Map<string, { label: string; n: number }>()
  for (const it of items) {
    const raw = key(it)?.trim()
    if (!raw) continue
    const k = norm(raw) || raw
    const cur = m.get(k)
    if (cur) cur.n++
    else m.set(k, { label: label ? label(raw) : raw, n: 1 })
  }
  return [...m.entries()].map(([k, v]) => ({ key: k, label: v.label, n: v.n, to: to(key(items.find((i) => (norm(key(i)) || key(i)) === k)!)!.trim()) }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'es'))
}

export function Summary() {
  const { current } = useCollection()
  const cars = useCars()
  const lines = useLines()
  const list = useMemo(() => cars.data ?? [], [cars.data])

  const stats = useMemo(() => {
    const lineName = new Map((lines.data ?? []).map((l) => [l.id, l.name]))
    const priced = list.filter((c) => c.price_paid != null)
    // Series incompletas: solo las que tienen un total conocido (no se asume que toda serie tenga total).
    const series = new Map<string, { name: string; total: number; have: Set<number> }>()
    for (const c of list) {
      if (!c.mini_collection?.trim() || !c.mini_total) continue
      const k = norm(c.mini_collection)
      const s = series.get(k) ?? { name: c.mini_collection.trim(), total: 0, have: new Set<number>() }
      s.total = Math.max(s.total, c.mini_total)
      if (c.mini_number) s.have.add(c.mini_number)
      series.set(k, s)
    }
    const incomplete = [...series.values()]
      .map((s) => ({ ...s, missing: Array.from({ length: s.total }, (_, i) => i + 1).filter((n) => !s.have.has(n)) }))
      .filter((s) => s.missing.length > 0)
      .sort((a, b) => a.missing.length - b.missing.length)
    return {
      total: list.length,
      invested: priced.reduce((a, c) => a + Number(c.price_paid), 0),
      pricedCount: priced.length,
      sth: list.filter((c) => c.is_sth).length,
      th: list.filter((c) => c.is_th && !c.is_sth).length,
      byLine: countBy(list, (c) => (c.line_id ? lineName.get(c.line_id) : null), () => '').map((r) => ({
        ...r, to: `/catalogo?linea=${list.find((c) => c.line_id && norm(lineName.get(c.line_id)) === r.key)?.line_id}`,
      })),
      bySerie: countBy(list, (c) => c.mini_collection, (k) => `/catalogo?serie=${encodeURIComponent(k)}`),
      byGroup: countBy(list, (c) => c.user_group, (k) => `/catalogo?grupo=${encodeURIComponent(k)}`),
      byYear: countBy(list, (c) => c.year?.toString(), (k) => `/catalogo?anio=${k}`).sort((a, b) => Number(b.label) - Number(a.label)),
      incomplete,
      recent: list.slice(0, 6),
    }
  }, [list, lines.data])

  const urls = useSignedUrls(stats.recent.map((c) => frontImage(c)?.thumb_path ?? frontImage(c)?.storage_path))
  const money = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: current?.currency ?? 'COP', maximumFractionDigits: 0 }).format(n)

  if (cars.isLoading) return <GridSkeleton n={4} />
  if (cars.error) return <ErrorBox error={cars.error} onRetry={() => cars.refetch()} />
  if (!list.length) return <Empty title="Aún no hay datos" action={<Link to="/nuevo" className="btn btn-primary">Agregar carro</Link>}>El resumen aparece cuando agregues carros.</Empty>

  return (
    <div className="space-y-6">
      <PageHeader kicker="Telemetría" title="Resumen"
        right={<Link to="/exportar" className="btn btn-secondary !min-h-10 text-sm"><Download size={16} /> Exportar</Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi to="/catalogo" icon={<Layers size={18} />} label="Carros" value={stats.total.toLocaleString('es-CO')} accent />
        <Kpi to="/catalogo?rareza=sth" icon={<Sparkles size={18} />} label="Super TH" value={String(stats.sth)} />
        <Kpi to="/catalogo?rareza=th" icon={<Gem size={18} />} label="Treasure Hunt" value={String(stats.th)} />
        {stats.pricedCount > 0
          ? <Kpi to="/catalogo?orden=precio" icon={<Wallet size={18} />} label={`Invertido (${stats.pricedCount} con precio)`} value={money(stats.invested)} small />
          : <Kpi icon={<Wallet size={18} />} label="Invertido" value="—" hint="Agrega precios en “Más detalles”" />}
      </div>

      {stats.incomplete.length > 0 && (
        <Section title="Series incompletas" hint="Solo series en las que escribiste el total (“3 de 10”).">
          <ul className="divide-y divide-line">
            {stats.incomplete.map((s) => {
              const have = s.total - s.missing.length
              return (
                <li key={s.name}>
                  <Link to={`/catalogo?serie=${encodeURIComponent(s.name)}`} className="block px-4 py-3 hover:bg-surface2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-display font-bold text-blue">{have} de {s.total}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface2">
                      <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--orange),var(--orange-2))]" style={{ width: `${(have / s.total) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted">Te faltan: {s.missing.slice(0, 12).map((n) => `#${n}`).join(', ')}{s.missing.length > 12 ? '…' : ''}</p>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Bars title="Por línea de colección" rows={stats.byLine} empty="Asigna la línea (Mainline, Premium…) en “Más detalles”." />
        <Bars title="Por serie" rows={stats.bySerie} empty="Aún no hay series registradas." />
        <Bars title="Por grupo" rows={stats.byGroup} empty="Aún no usas grupos propios." />
        <Bars title="Por año" rows={stats.byYear} empty="Aún no hay años registrados." />
      </div>

      <Section title="Últimos agregados">
        <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3">
          {stats.recent.map((c, i) => <CarCard key={c.id} index={i} car={c} lines={lines.data ?? []} urls={urls.data} />)}
        </div>
      </Section>
    </div>
  )
}

function Kpi({ to, icon, label, value, accent, small, hint }: { to?: string; icon: ReactNode; label: string; value: string; accent?: boolean; small?: boolean; hint?: string }) {
  const body = (
    <>
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{icon}{label}</p>
      <p className={`mt-1 font-display font-bold ${small ? 'text-xl' : 'text-4xl'} ${accent ? 'text-gradient' : 'text-blue'}`}>{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </>
  )
  return to
    ? <Link to={to} className="card grid-bg block animate-rise p-4 transition hover:border-orange/50 active:scale-[.98]">{body}</Link>
    : <div className="card grid-bg p-4">{body}</div>
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Bars({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n))
  return (
    <Section title={title}>
      {rows.length === 0 ? <p className="px-4 py-4 text-sm text-muted">{empty}</p> : (
        <ul className="py-1">
          {rows.slice(0, 8).map((r) => (
            <li key={r.key}>
              <Link to={r.to} className="flex items-center gap-3 px-4 py-2 hover:bg-surface2">
                <span className="w-28 shrink-0 truncate text-sm">{r.label}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface2">
                  <span className="block h-full rounded-full bg-blue/80" style={{ width: `${(r.n / max) * 100}%` }} />
                </span>
                <span className="w-8 text-right font-display text-sm font-bold">{r.n}</span>
                <ChevronRight size={16} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
