import { Link } from 'react-router-dom'
import type { Car, NamedItem } from '../lib/types'
import { frontImage } from '../lib/data'
import { rarities } from '../lib/visual'
import { CarImage } from './CarImage'
import { ColorDot, RarityBadge } from './Rarity'

export function carSubtitle(car: Car) {
  const serie = car.mini_collection ? `${car.mini_collection}${car.mini_number ? ` ${car.mini_number}${car.mini_total ? `/${car.mini_total}` : ''}` : ''}` : null
  return [car.year, serie].filter(Boolean).join(' · ')
}

export function CarCard({ car, lines, urls, index = 0 }: {
  car: Car; brands?: NamedItem[]; lines: NamedItem[]; urls: Record<string, string> | undefined; index?: number
}) {
  const rs = rarities(car, lines).filter((r) => r !== 'mainline')
  return (
    <Link to={`/carro/${car.id}`} viewTransition style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
      className="card group flex animate-rise flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-orange/50 active:scale-[.98]">
      <div className="relative">
        <CarImage image={frontImage(car)} urls={urls} className="aspect-[4/3] w-full" style={{ viewTransitionName: `car-${car.id}` }} />
        {rs.length > 0 && <div className="absolute right-1.5 top-1.5 flex flex-col items-end gap-1">{rs.map((r) => <RarityBadge key={r} r={r} />)}</div>}
        {car.series_number && (
          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 font-display text-[11px] font-bold text-white">
            #{car.series_number}{car.series_total ? `/${car.series_total}` : ''}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-tight">{car.casting_name}</h3>
        <p className="truncate text-xs text-muted">{carSubtitle(car) || '—'}</p>
        {car.color && (
          <p className="mt-auto flex items-center gap-1.5 truncate pt-1 text-xs text-muted">
            <ColorDot color={car.color} className="h-2.5 w-2.5" />{car.color}
          </p>
        )}
      </div>
    </Link>
  )
}
