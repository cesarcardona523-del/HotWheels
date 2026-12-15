import { useId } from 'react'

/**
 * Diecast Vault: emblema propio (bóveda hexagonal + silueta de auto deportivo).
 * Marca original de la app; no usa logotipos de fabricantes de juguetes.
 */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  // id único: un degradado con id repetido dentro de un contenedor oculto no se pinta.
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Diecast Vault">
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff3d00" />
          <stop offset="1" stopColor="#ff8a00" />
        </linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      {/* bóveda hexagonal */}
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="#0b1120" stroke={`url(#c${id})`} strokeWidth="2.5" />
      <path d="M32 9.5 51.5 21v22L32 54.5 12.5 43V21z" fill="none" stroke="#1e293b" strokeWidth="1.5" />
      {/* estela de fuego */}
      <path d="M10 38c8-1 14-6 22-6-6 2-9 5-10 8z" fill={`url(#f${id})`} />
      {/* silueta aerodinámica */}
      <path d="M14 41c4-6 11-9 20-9 5 0 9 1 12 3l6 3c1.5.7 2 2 2 3.5V44H14z" fill={`url(#c${id})`} />
      <path d="M27 34.5c3-1.6 6-2.2 9-2.2l5 2.7H27z" fill="#0b1120" opacity=".85" />
      <circle cx="22" cy="44.5" r="4" fill="#0b1120" stroke={`url(#f${id})`} strokeWidth="2.2" />
      <circle cx="45" cy="44.5" r="4" fill="#0b1120" stroke={`url(#f${id})`} strokeWidth="2.2" />
    </svg>
  )
}

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const mark = { sm: 'h-9 w-9', md: 'h-12 w-12', lg: 'h-16 w-16' }[size]
  const title = { sm: 'text-lg', md: 'text-2xl', lg: 'text-4xl' }[size]
  const sub = { sm: 'text-[9px]', md: 'text-[10px]', lg: 'text-xs' }[size]
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className={`${mark} shrink-0`} />
      <div className="leading-none">
        <div className={`${title} font-display font-bold uppercase tracking-tight`}>
          Diecast <span className="text-gradient">Vault</span>
        </div>
        <div className={`${sub} mt-1 font-display font-semibold uppercase tracking-[.3em] text-muted`}>Colección a escala</div>
      </div>
    </div>
  )
}
