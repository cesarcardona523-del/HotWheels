import { useRef, useState } from 'react'
import { compressImage, importImageFromUrl, searchImages, validateImageFile, type PendingImage, type SearchItem } from '../lib/images'
import { UploadPill, type UploadState } from './UploadPill'
import { vibrate } from '../lib/visual'
import type { CarImage as Img, ImageSide } from '../lib/types'
import { CarImage } from './CarImage'
import { Camera, Link2, ImageSearch } from './icons'

/** Dos formas activas en Etapa 1: subir archivo y pegar URL. "Buscar imagen" (Google) llega en Etapa 2. */
export function ImagePicker({ side, collectionId, carId, existing, existingUrls, pending, onChange, searchQuery = '' }: {
  side: ImageSide
  collectionId: string
  carId: string
  existing: Img | undefined
  existingUrls: Record<string, string> | undefined
  pending: PendingImage | null
  onChange: (p: PendingImage | null) => void
  searchQuery?: string
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'none' | 'url' | 'google'>('none')
  const [results, setResults] = useState<SearchItem[] | null>(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [up, setUp] = useState<UploadState | null>(null)
  const [retry, setRetry] = useState<(() => void) | null>(null)

  const finish = (label: string) => {
    setUp({ phase: 'done', label }); vibrate(40)
    setTimeout(() => setUp((u) => (u?.phase === 'done' ? null : u)), 1600)
  }
  const fail = (label: string, again: () => void) => { setUp({ phase: 'error', label }); setRetry(() => again); vibrate(120) }

  /** Importación desde el servidor: no informa avance, así que la barra se acerca sola al 90 % y se completa al terminar. */
  async function withFakeProgress<T>(label: string, thumb: string | undefined, job: () => Promise<T>): Promise<T> {
    let pct = 5
    setUp({ phase: 'working', label, pct, thumb })
    const t = setInterval(() => { pct += (90 - pct) * 0.12; setUp({ phase: 'working', label, pct, thumb }) }, 200)
    try { return await job() } finally { clearInterval(t) }
  }
  const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return 'internet' } }
  const title = side === 'front' ? 'Foto' : 'Foto del reverso'

  function onFile(f: File | undefined) {
    setErr(null)
    if (!f) return
    const v = validateImageFile(f)
    if (v) return setErr(v)
    const previewUrl = URL.createObjectURL(f)
    onChange({ side, source: 'upload', isReference: false, file: f, previewUrl })
    // Se optimiza de una vez (con avance real): al guardar solo queda subir unos pocos KB.
    const run = async () => {
      setUp({ phase: 'working', label: 'Optimizando foto…', pct: 0, thumb: previewUrl })
      try {
        const compressed = await compressImage(f, (pct) => setUp({ phase: 'working', label: 'Optimizando foto…', pct, thumb: previewUrl }))
        onChange({ side, source: 'upload', isReference: false, file: f, compressed, previewUrl })
        finish(`Foto lista · ${Math.max(1, Math.round(compressed.main.size / 1024))} KB`)
      } catch {
        fail('No se pudo optimizar', run) // al guardar se intentará de nuevo
      }
    }
    run()
  }

  async function onGoogle() {
    setErr(null); setResults(null)
    if (searchQuery.trim().length < 2) return setErr('Escribe primero el nombre o la marca y línea del carro.')
    setMode('google'); setBusy(true)
    try { setResults(await searchImages(searchQuery)) }
    catch (e) { setErr(e instanceof Error ? e.message : 'No se pudo buscar.'); setMode('none') }
    finally { setBusy(false) }
  }

  async function pick(item: SearchItem) {
    setErr(null); setBusy(true); setMode('none')
    try {
      const path = await withFakeProgress(`Importando de ${item.source || host(item.url)}…`, item.thumb, () => importImageFromUrl(collectionId, carId, side, item.url))
      onChange({ side, source: 'google', isReference: true, importedPath: path, sourceUrl: item.page ?? item.url, previewUrl: item.thumb })
      setResults(null); finish('Foto guardada')
    } catch (e) {
      setMode('google')
      fail(e instanceof Error ? e.message : 'No se pudo importar', () => pick(item))
    } finally { setBusy(false) }
  }

  async function onImport() {
    setErr(null)
    let u: URL
    try { u = new URL(url.trim()) } catch { return setErr('URL no válida.') }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return setErr('La URL debe empezar por https://')
    setBusy(true)
    try {
      setMode('none')
      const path = await withFakeProgress(`Importando de ${host(u.toString())}…`, undefined, () => importImageFromUrl(collectionId, carId, side, u.toString()))
      onChange({ side, source: 'url', isReference: true, importedPath: path, sourceUrl: u.toString(), previewUrl: u.toString() })
      setUrl(''); finish('Foto guardada')
    } catch (e) {
      setMode('url')
      fail(e instanceof Error ? e.message : 'No se pudo importar', onImport)
    } finally { setBusy(false) }
  }

  return (
    <div className="card space-y-3 p-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold">{title}</span>
        {pending && <button type="button" className="text-sm text-muted" onClick={() => onChange(null)}>Quitar cambio</button>}
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
        {pending ? <img src={pending.previewUrl} alt="" className="h-full w-full bg-surface2 object-contain" referrerPolicy="no-referrer" />
          : <CarImage image={existing} urls={existingUrls} full className="h-full w-full" />}
        {up && <UploadPill state={up} onRetry={retry ? () => { setUp(null); retry() } : undefined} />}
      </div>
      {pending && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-orange" checked={!pending.isReference}
            onChange={(e) => onChange({ ...pending, isReference: !e.target.checked })} />
          Es una foto propia de mi ejemplar (no de referencia)
        </label>
      )}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="btn btn-secondary min-h-14 !flex-col !gap-0 !px-1 text-xs" onClick={() => fileRef.current?.click()}><Camera size={20} aria-hidden />Cámara / galería</button>
        <button type="button" className="btn btn-secondary min-h-14 !flex-col !gap-0 !px-1 text-xs" onClick={() => setMode(mode === 'url' ? 'none' : 'url')}><Link2 size={20} aria-hidden />Pegar URL</button>
        <button type="button" className="btn btn-secondary min-h-14 !flex-col !gap-0 !px-1 text-xs" disabled={busy} onClick={onGoogle}><ImageSearch size={20} aria-hidden />Buscar imagen</button>
      </div>
      {mode === 'url' && (
        <div className="flex gap-2">
          <input className="field" inputMode="url" placeholder="https://…/imagen.jpg" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="button" className="btn btn-primary shrink-0" disabled={busy || !url} onClick={onImport}>{busy ? '…' : 'Importar'}</button>
        </div>
      )}
      {mode === 'google' && (
        <div className="space-y-2">
          <p className="text-xs text-muted">Resultados de Google para “{searchQuery}”. Toca una imagen para usarla como referencia.</p>
          {busy && !results && <div className="grid grid-cols-3 gap-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton aspect-square" />)}</div>}
          {results?.length === 0 && <p className="text-sm text-muted">Sin resultados. Prueba con otro nombre o usa “Pegar URL”.</p>}
          {results && results.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {results.map((r) => (
                <button key={r.url} type="button" disabled={busy} onClick={() => pick(r)} className="overflow-hidden rounded-xl border border-line bg-surface2 text-left active:scale-95">
                  <img src={r.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full object-cover" />
                  <span className="block truncate px-1.5 py-1 text-[10px] text-muted">{r.source}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
    </div>
  )
}
