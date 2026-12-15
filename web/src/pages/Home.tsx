import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, CircleHelp, Heart, Plus, ScanBarcode, Search, XCircle, X } from 'lucide-react'
import { frontImage, useSearchIndex, useSignedUrls, useWishlist } from '../lib/data'
import { search, searchWishlist } from '../lib/search'
import { rarities } from '../lib/visual'
import { useCollection } from '../context/CollectionContext'
import { CarImage } from '../components/CarImage'
import { CarCard, carSubtitle } from '../components/CarCard'
import { ColorDot, RarityBadge } from '../components/Rarity'
import { Scanner } from '../components/Scanner'
import { Badge, Empty, ErrorBox, GridSkeleton } from '../components/ui'
import { CONDITION_LABEL } from '../lib/types'

export function Home() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [scanning, setScanning] = useState(false)
  const dq = useDeferredValue(q)
  const inputRef = useRef<HTMLInputElement>(null)
  const { index, cars, lines } = useSearchIndex()
  const wishlist = useWishlist()
  const { canEdit } = useCollection()
  const hits = useMemo(() => search(index, dq), [index, dq])
  const wishHits = useMemo(() => searchWishlist(wishlist.data ?? [], dq), [wishlist.data, dq])
  const top = hits[0]
  const strong = top && (top.kind === 'code' || top.kind === 'name' || top.score < 0.2)
  const urls = useSignedUrls(hits.slice(0, 13).map((h) => frontImage(h.car)?.thumb_path ?? frontImage(h.car)?.storage_path))

  useEffect(() => {
    const t = setTimeout(() => setParams(q ? { q } : {}, { replace: true }), 300)
    return () => clearTimeout(t)
  }, [q, setParams])

  const onScan = useCallback((code: string) => { setScanning(false); setQ(code) }, [])
  const L = lines.data ?? []
  // Destacado: el Super TH más reciente o, si no hay, el último agregado (la lista viene ordenada por fecha).
  const latest = cars.data?.find((c) => c.is_sth) ?? cars.data?.[0]
  const total = cars.data?.length ?? 0
  const addHref = `/nuevo?nombre=${encodeURIComponent(dq)}`

  return (
    <div className="space-y-4">
      <div className="sticky top-[calc(3.5rem+1px+env(safe-area-inset-top))] z-10 -mx-4 -mt-4 bg-bg/90 px-4 pb-3 pt-3 backdrop-blur-md">
        <label htmlFor="q" className="sr-only">Buscar en tu colección</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={22} />
            <input id="q" ref={inputRef} autoFocus type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
              className="field !rounded-2xl !py-4 pl-12 pr-11 text-lg" placeholder="Modelo, marca, código…"
              value={q} onChange={(e) => setQ(e.target.value)} />
            {q && (
              <button aria-label="Borrar búsqueda" className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
                onClick={() => { setQ(''); inputRef.current?.focus() }}><X size={20} /></button>
            )}
          </div>
          <button className="btn btn-primary !h-auto !rounded-2xl !px-4" aria-label="Escanear código de barras" onClick={() => setScanning(true)}>
            <ScanBarcode size={24} />
          </button>
        </div>
      </div>

      {scanning && <Scanner onResult={onScan} onClose={() => setScanning(false)} />}

      {cars.isLoading ? <GridSkeleton n={4} /> :
        cars.error ? <ErrorBox error={cars.error} onRetry={() => cars.refetch()} /> :
        !dq.trim() ? (
          total === 0 ? (
            <Empty title="Tu garaje está vacío" action={canEdit && <Link to="/nuevo" className="btn btn-primary"><Plus size={18} /> Agregar mi primer carro</Link>}>
              Agrega tus carros y luego búscalos aquí desde la tienda para saber al instante si ya los tienes.
            </Empty>
          ) : (
            <div className="space-y-3">
              <div className="card grid-bg flex animate-rise items-center gap-4 px-5 py-4">
                <p className="font-display text-5xl font-bold text-gradient">{total}</p>
                <p className="text-sm text-muted">carros en tu colección. Escribe o escanea el código para saber si ya lo tienes.</p>
              </div>
              {latest && <Featured car={latest} lines={L} />}
            </div>
          )
        ) : !top ? (
          <section className="animate-rise space-y-3" aria-live="polite">
            <div className="rounded-3xl border-2 border-blue/60 bg-blue/10 p-6 text-center">
              <XCircle className="mx-auto mb-2 text-blue" size={40} />
              <p className="font-display text-3xl font-bold text-blue">NO ESTÁ EN TU COLECCIÓN</p>
              <p className="mt-2 text-muted">Nada coincide con “{dq}”.</p>
              {canEdit && <Link to={addHref} className="btn btn-primary mt-4"><Plus size={18} /> Agregarlo</Link>}
            </div>
            <WishNotice items={wishHits} />
          </section>
        ) : (
          <>
            <section aria-live="polite" className={`animate-rise overflow-hidden rounded-3xl border-2 ${strong ? 'border-ok bg-ok/10' : 'border-orange bg-orange/10'}`}>
              <p className={`flex items-center gap-2 px-5 pt-4 font-display text-3xl font-bold ${strong ? 'text-ok' : 'text-orange'}`}>
                {strong ? <CheckCircle2 size={32} /> : <CircleHelp size={32} />}
                {strong ? 'YA LO TIENES' : '¿YA LO TIENES?'}
              </p>
              <p className="px-5 text-sm text-muted">
                {top.kind === 'code' ? 'Coincide el código.' : strong ? 'Coincidencia por nombre.' : 'Coincidencia parecida: revisa los datos.'}
                {hits.length > 1 && ` ${hits.length} resultados.`}
              </p>
              <Link to={`/carro/${top.car.id}`} className="mt-3 flex gap-4 bg-black/15 p-4">
                <CarImage image={frontImage(top.car)} urls={urls.data} className="h-28 w-36 shrink-0 overflow-hidden rounded-xl" />
                <div className="min-w-0 space-y-1">
                  <h2 className="text-xl font-bold leading-tight">{top.car.casting_name}</h2>
                  <p className="text-sm text-muted">{carSubtitle(top.car)}</p>
                  {top.car.color && <p className="flex items-center gap-1.5 text-sm"><ColorDot color={top.car.color} />{top.car.color}{top.car.variant && ` · ${top.car.variant}`}</p>}
                  <div className="flex flex-wrap gap-1">
                    {rarities(top.car, L).map((r) => <RarityBadge key={r} r={r} />)}
                    {top.car.condition && <Badge>{CONDITION_LABEL[top.car.condition]}</Badge>}
                    {top.car.user_group && <Badge>{top.car.user_group}</Badge>}
                  </div>
                </div>
              </Link>
            </section>
            <WishNotice items={wishHits} />
            {hits.length > 1 && (
              <>
                <h3 className="font-display font-bold text-muted">Otros resultados</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {hits.slice(1, 13).map((h, i) => <CarCard key={h.car.id} index={i} car={h.car} lines={L} urls={urls.data} />)}
                </div>
                {hits.length > 13 && <Link className="block text-center text-orange" to={`/catalogo?q=${encodeURIComponent(dq)}`}>Ver los {hits.length} resultados en el catálogo →</Link>}
              </>
            )}
          </>
        )}
    </div>
  )
}

function WishNotice({ items }: { items: { id: string; casting_name: string }[] }) {
  if (!items.length) return null
  return (
    <Link to="/deseados" className="card flex items-center gap-3 border-orange/40 p-4">
      <Heart className="shrink-0 text-orange" fill="currentColor" size={22} />
      <span className="text-sm">
        <b>Está en tu lista de deseados:</b> {items.slice(0, 2).map((w) => w.casting_name).join(', ')}{items.length > 2 && ` y ${items.length - 2} más`}
      </span>
    </Link>
  )
}

function Featured({ car, lines }: { car: import('../lib/types').Car; lines: import('../lib/types').NamedItem[] }) {
  const img = frontImage(car)
  const urls = useSignedUrls([img?.storage_path])
  return (
    <Link to={`/carro/${car.id}`} viewTransition style={{ animationDelay: '80ms' }}
      className="card group relative flex animate-rise items-center gap-3 overflow-hidden p-3 transition hover:border-orange/50 active:scale-[.99]">
      <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange/15 blur-2xl" />
      <div className="relative min-w-0 flex-1 pl-1">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[.25em] text-orange">{car.is_sth ? 'Joya de la colección' : 'Último agregado'}</p>
        <h2 className="mt-1 line-clamp-2 text-xl font-bold leading-tight">{car.casting_name}</h2>
        <p className="mt-0.5 truncate text-sm text-muted">{carSubtitle(car)}</p>
        <div className="mt-2 flex flex-wrap gap-1">{rarities(car, lines).map((r) => <RarityBadge key={r} r={r} />)}</div>
      </div>
      <CarImage image={img} urls={urls.data} full className="relative h-28 w-36 shrink-0 overflow-hidden rounded-xl transition duration-300 group-hover:scale-105"
        style={{ viewTransitionName: `car-${car.id}` }} />
    </Link>
  )
}
