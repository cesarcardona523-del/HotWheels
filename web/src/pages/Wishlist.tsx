import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ExternalLink, Heart, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCars, useWishlist } from '../lib/data'
import { useCollection } from '../context/CollectionContext'
import { errorMessage, supabase } from '../lib/supabase'
import { search, buildIndex } from '../lib/search'
import { PRIORITY_LABEL, type WishItem } from '../lib/types'
import { Empty, ErrorBox, GridSkeleton, PageHeader } from '../components/ui'
import { ColorDot } from '../components/Rarity'

const PRIORITY_STYLE: Record<1 | 2 | 3, string> = {
  1: 'border-orange text-orange bg-orange/12',
  2: 'border-blue/60 text-blue bg-blue/10',
  3: 'border-line text-muted bg-surface2',
}

export function Wishlist() {
  const { current, canEdit } = useCollection()
  const list = useWishlist()
  const cars = useCars()
  const nav = useNavigate()
  const qc = useQueryClient()
  const [adding, setAdding] = useState(false)
  const [showBought, setShowBought] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const reload = () => qc.invalidateQueries({ queryKey: ['wishlist', current?.id] })

  const index = useMemo(() => buildIndex(cars.data ?? [], [], []), [cars.data])
  const items = list.data ?? []
  const pending = items.filter((w) => !w.purchased_car_id)
  const bought = items.filter((w) => w.purchased_car_id)
  const got = items.length ? Math.round((bought.length / items.length) * 100) : 0

  /** "Ya lo compré": avisa si ya hay uno parecido en la colección antes de pasar al formulario. */
  function buy(w: WishItem) {
    const hit = search(index, w.casting_name).find((h) => h.kind !== 'text' && (!w.year || h.car.year === w.year))
    if (hit && !confirm(`Ya tienes “${hit.car.casting_name}”${hit.car.year ? ` (${hit.car.year})` : ''}${hit.car.color ? `, ${hit.car.color}` : ''} en la colección.\n\n¿Agregarlo de todas formas?`)) return
    nav(`/nuevo?deseo=${w.id}`)
  }
  async function remove(w: WishItem) {
    if (!confirm(`¿Quitar “${w.casting_name}” de la lista?`)) return
    const { error } = await supabase.from('hw_wishlist_items').delete().eq('id', w.id)
    if (error) setErr(errorMessage(error)); else reload()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader kicker="Por conseguir" title="Lista de deseados"
        right={canEdit && <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} /> Agregar</button>} />

      {items.length > 0 && (
        <div className="card grid-bg flex items-center gap-4 p-4">
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--line)" strokeWidth="4" />
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--orange)" strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${(got / 100) * 97.4} 97.4`} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-bold">{got}%</span>
          </div>
          <div>
            <p className="font-display text-lg font-bold">{bought.length} de {items.length} conseguidos</p>
            <p className="text-sm text-muted">{pending.length ? `Te faltan ${pending.length}. ¡A la caza!` : '¡Completaste tu lista!'}</p>
          </div>
        </div>
      )}

      {adding && <AddWish onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload() }} />}
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}

      {list.isLoading ? <GridSkeleton n={3} /> : list.error ? <ErrorBox error={list.error} onRetry={() => list.refetch()} /> :
        pending.length === 0 && !adding ? (
          <Empty title={items.length ? 'No te falta nada' : 'Aún no tienes deseados'}
            action={canEdit && <button className="btn btn-primary" onClick={() => setAdding(true)}><Heart size={18} /> Agregar un deseado</button>}>
            Anota los carros que buscas. Al buscar en la tienda te avisaremos si alguno está en esta lista, y tu familia sabrá qué regalarte.
          </Empty>
        ) : (
          <ul className="space-y-2">
            {pending.map((w) => (
              <li key={w.id} className="card flex animate-rise items-start gap-3 p-4">
                <span className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-display text-xs font-bold ${PRIORITY_STYLE[w.priority]}`}>{PRIORITY_LABEL[w.priority]}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold leading-tight">{w.casting_name}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                    {w.year && <span>{w.year}</span>}
                    {w.mini_collection && <span>{w.mini_collection}</span>}
                    {w.color && <span className="flex items-center gap-1"><ColorDot color={w.color} className="h-2.5 w-2.5" />{w.color}</span>}
                  </p>
                  {w.notes && <p className="mt-1 text-sm">{w.notes}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {canEdit && <button className="btn btn-primary !min-h-10 text-sm" onClick={() => buy(w)}><ShoppingBag size={16} /> Ya lo compré</button>}
                    {w.link && <a className="btn btn-secondary !min-h-10 text-sm" href={w.link} target="_blank" rel="noreferrer noopener"><ExternalLink size={16} /> Ver enlace</a>}
                    {canEdit && <button className="btn !min-h-10 text-sm text-muted" aria-label={`Quitar ${w.casting_name}`} onClick={() => remove(w)}><Trash2 size={16} /></button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

      {bought.length > 0 && (
        <div>
          <button className="min-h-11 text-sm text-muted underline" onClick={() => setShowBought(!showBought)}>{showBought ? 'Ocultar' : 'Ver'} conseguidos ({bought.length})</button>
          {showBought && (
            <ul className="mt-2 space-y-1">
              {bought.map((w) => (
                <li key={w.id} className="flex items-center gap-2 text-sm text-muted">
                  <CheckCircle2 size={16} className="text-ok" />
                  <Link to={`/carro/${w.purchased_car_id}`} className="hover:text-ink">{w.casting_name}{w.year ? ` · ${w.year}` : ''}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function AddWish({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { current } = useCollection()
  const [f, setF] = useState({ casting_name: '', year: '', color: '', mini_collection: '', priority: 2 as 1 | 2 | 3, link: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v }))

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!current) return
    if (!f.casting_name.trim()) return setErr('Escribe el nombre del carro.')
    const year = f.year ? Number(f.year) : null
    if (year !== null && (year < 1950 || year > 2100)) return setErr('Año entre 1950 y 2100.')
    let link: string | null = f.link.trim() || null
    if (link) { try { const u = new URL(link); if (!/^https?:$/.test(u.protocol)) throw 0 } catch { return setErr('El enlace debe empezar por https://') } }
    setBusy(true); setErr(null)
    const { error } = await supabase.from('hw_wishlist_items').insert({
      collection_id: current.id, casting_name: f.casting_name.trim(), year, color: f.color.trim() || null,
      mini_collection: f.mini_collection.trim() || null, priority: f.priority, link, notes: f.notes.trim() || null,
    })
    setBusy(false)
    if (error) setErr(errorMessage(error)); else onSaved()
  }

  return (
    <form onSubmit={save} className="card animate-rise space-y-3 border-orange/40 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Nuevo deseado</h2>
        <button type="button" className="flex h-11 w-11 items-center justify-center text-muted" aria-label="Cerrar" onClick={onClose}><X size={20} /></button>
      </div>
      <div>
        <label className="label" htmlFor="w-name">Nombre *</label>
        <input id="w-name" className="field" autoFocus value={f.casting_name} onChange={(e) => set('casting_name', e.target.value)} placeholder="Ej. Nissan Skyline GT-R" maxLength={120} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="w-year">Año</label><input id="w-year" className="field" type="number" inputMode="numeric" value={f.year} onChange={(e) => set('year', e.target.value)} /></div>
        <div><label className="label" htmlFor="w-color">Color</label><input id="w-color" className="field" value={f.color} onChange={(e) => set('color', e.target.value)} /></div>
      </div>
      <div><label className="label" htmlFor="w-serie">Serie</label><input id="w-serie" className="field" value={f.mini_collection} onChange={(e) => set('mini_collection', e.target.value)} placeholder="HW Flames" /></div>
      <div>
        <span className="label">Prioridad</span>
        <div className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((p) => (
            <button key={p} type="button" onClick={() => set('priority', p)} className={`btn ${f.priority === p ? 'btn-primary' : 'btn-secondary'}`}>{PRIORITY_LABEL[p]}</button>
          ))}
        </div>
      </div>
      <div><label className="label" htmlFor="w-link">Enlace (opcional)</label><input id="w-link" className="field" inputMode="url" value={f.link} onChange={(e) => set('link', e.target.value)} placeholder="https://…" /></div>
      <div><label className="label" htmlFor="w-notes">Notas</label><input id="w-notes" className="field" value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy || !navigator.onLine}>{!navigator.onLine ? 'Sin conexión' : busy ? 'Guardando…' : 'Guardar deseado'}</button>
    </form>
  )
}
