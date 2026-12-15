import { CarFront } from 'lucide-react'
import type { CarImage as Img } from '../lib/types'

/** Miniatura con carga diferida; `urls` viene de useSignedUrls. */
export function CarImage({ image, urls, full = false, className = '', style }: {
  image: Img | null | undefined
  urls: Record<string, string> | undefined
  full?: boolean
  className?: string
  style?: import('react').CSSProperties
}) {
  const path = image ? (full ? image.storage_path : image.thumb_path ?? image.storage_path) : null
  const src = path ? urls?.[path] : undefined
  const stage = 'bg-[radial-gradient(ellipse_at_50%_35%,var(--surface2),var(--surface))]'
  if (!image) {
    return <div style={style} className={`flex items-center justify-center text-muted/50 ${stage} ${className}`} aria-label="Sin foto"><CarFront size={40} strokeWidth={1.5} /></div>
  }
  return (
    <div style={style} className={`relative ${stage} ${className}`}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" /> : <div className="skeleton h-full w-full rounded-none" />}
      {image.is_reference && (
        <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-blue">REFERENCIA</span>
      )}
    </div>
  )
}
