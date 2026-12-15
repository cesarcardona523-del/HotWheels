import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Archive, FileSpreadsheet, FileText } from 'lucide-react'
import { useBrands, useCars, useLines, useWishlist } from '../lib/data'
import { useCollection } from '../context/CollectionContext'
import { IMAGE_BUCKET, errorMessage, supabase } from '../lib/supabase'
import { Empty, ErrorBox, GridSkeleton, PageHeader } from '../components/ui'
import { useOnline } from '../lib/hooks'

export function Export() {
  const { current } = useCollection()
  const cars = useCars(), brands = useBrands(), lines = useLines(), wishlist = useWishlist()
  const online = useOnline()
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const members = useQuery({
    queryKey: ['members', current?.id],
    enabled: !!current,
    queryFn: async () => {
      const { data, error } = await supabase.from('hw_collection_members').select('*').eq('collection_id', current!.id)
      if (error) throw error
      return data
    },
  })
  if (!current || cars.isLoading) return <GridSkeleton n={2} />
  if (cars.error) return <ErrorBox error={cars.error} onRetry={() => cars.refetch()} />
  const list = cars.data ?? []
  const people = () => Object.fromEntries((members.data ?? []).filter((m) => m.user_id).map((m) => [m.user_id, m.email]))

  const run = async (kind: 'xlsx' | 'csv' | 'zip') => {
    setMsg(null)
    const mod = await import('../lib/export') // xlsx y jszip son pesados: carga diferida
    const rows = mod.carsToRows(list, brands.data ?? [], lines.data ?? [], people())
    if (kind === 'xlsx') return mod.exportXlsx(current.name, rows)
    if (kind === 'csv') return mod.exportCsv(current.name, rows)
    try {
      setProgress({ done: 0, total: 0 })
      const r = await mod.exportBackup(current.name,
        { cars: list, wishlist: wishlist.data ?? [], brands: brands.data ?? [], lines: lines.data ?? [] }, rows,
        async (paths) => {
          const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(paths, 600)
          if (error) throw error
          return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl as string]))
        },
        (done, total) => setProgress({ done, total }))
      setMsg(r.failed ? `Respaldo listo con ${r.photos} fotos; ${r.failed} no se pudieron descargar (ver fotos-no-descargadas.txt).` : `Respaldo listo con ${r.photos} fotos.`)
    } catch (e) { setMsg(errorMessage(e)) }
    finally { setProgress(null) }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader kicker="Tus datos" title="Exportar y respaldar" />
      {list.length === 0 ? <Empty title="Nada que exportar">La colección aún no tiene carros.</Empty> : (
        <>
          <div className="card space-y-4 p-5">
            <p>Exporta los <b>{list.length}</b> carros de <b>{current.name}</b> con todos sus campos.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button className="btn btn-primary" onClick={() => run('xlsx')}><FileSpreadsheet size={18} /> Excel (.xlsx)</button>
              <button className="btn btn-secondary" onClick={() => run('csv')}><FileText size={18} /> CSV</button>
            </div>
          </div>
          <div className="card space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Archive size={20} /> Respaldo completo</h2>
            <p className="text-sm text-muted">Un archivo ZIP con tus datos (Excel y JSON), la lista de deseados y todas las fotos. Puede tardar y pesar varios MB; mejor con Wi‑Fi.</p>
            <button className="btn btn-secondary w-full" disabled={!!progress || !online} onClick={() => run('zip')}>
              {progress ? `Descargando fotos ${progress.done} de ${progress.total}…` : online ? 'Descargar respaldo (.zip)' : 'Necesita conexión'}
            </button>
            {progress && progress.total > 0 && (
              <div className="h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full bg-orange transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
            )}
            {msg && <p className="text-sm" role="status">{msg}</p>}
          </div>
          <p className="text-xs text-muted">Solo se exporta lo que tu rol te permite ver.</p>
        </>
      )}
    </div>
  )
}
