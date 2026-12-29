import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, Heart, LayoutGrid, Moon, Plus, Search, Settings, Sun, SunMoon, WifiOff } from 'lucide-react'
import { useCollection } from '../context/CollectionContext'
import { ROLE_LABEL } from '../lib/types'
import { useOnline, useTheme, type Theme } from '../lib/hooks'
import { Logo, LogoMark } from './Logo'

const NAV = [
  { to: '/', label: 'Buscar', Icon: Search, end: true },
  { to: '/catalogo', label: 'Catálogo', Icon: LayoutGrid },
  { to: '/nuevo', label: 'Agregar', Icon: Plus, editor: true },
  { to: '/deseados', label: 'Deseados', Icon: Heart },
  { to: '/resumen', label: 'Resumen', Icon: BarChart3 },
]
const NEXT: Record<Theme, Theme> = { system: 'dark', dark: 'light', light: 'system' }
const THEME_LABEL: Record<Theme, string> = { system: 'Tema del sistema', dark: 'Tema oscuro', light: 'Tema claro' }

export function Layout() {
  const { collections, current, setCurrentId, canEdit } = useCollection()
  const nav = useNavigate()
  const online = useOnline()
  const [theme, setTheme] = useTheme()
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : SunMoon
  const items = NAV.filter((n) => !n.editor || canEdit)
  // En el formulario la barra inferior se reemplaza por los botones Guardar/Cancelar.
  const { pathname } = useLocation()
  const inForm = /^\/(nuevo|carro\/[^/]+\/editar)$/.test(pathname)
  // Pestaña activa para el indicador naranja que se desliza (-1 si la página no está en la barra).
  const active = items.findIndex((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-line bg-surface p-4 md:flex">
        <div className="mb-6"><Logo size="sm" /></div>
        {items.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${isActive ? 'bg-orange/12 text-orange' : 'text-muted hover:bg-surface2 hover:text-ink'}`}>
            <Icon size={20} strokeWidth={2.2} />{label}
          </NavLink>
        ))}
        <NavLink to="/colecciones" className={({ isActive }) => `mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold ${isActive ? 'bg-orange/12 text-orange' : 'text-muted hover:bg-surface2 hover:text-ink'}`}>
          <Settings size={20} />Colección y ajustes
        </NavLink>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="grid-bg sticky top-0 z-20 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <div className="flex h-14 items-center gap-2 px-4">
            <Link to="/" aria-label="Inicio" className="md:hidden"><LogoMark className="h-9 w-9 shrink-0" /></Link>
            {collections.length > 1 ? (
              <select aria-label="Colección actual" className="field min-w-0 flex-1 !py-2 font-display font-bold" value={current?.id ?? ''}
                onChange={(e) => { setCurrentId(e.target.value); nav('/') }}>
                {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : (
              <span className="min-w-0 flex-1 truncate font-display text-lg font-bold">{current?.name}</span>
            )}
            {!online && (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-blue/15 px-2 py-1 text-xs font-semibold text-blue" role="status">
                <WifiOff size={14} /> Sin señal
              </span>
            )}
            {current && online && <span className="hidden shrink-0 rounded-md bg-surface2 px-2 py-1 text-xs text-muted sm:inline">{ROLE_LABEL[current.role]}</span>}
            <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:text-ink" aria-label={`${THEME_LABEL[theme]}. Cambiar`}
              title={THEME_LABEL[theme]} onClick={() => setTheme(NEXT[theme])}>
              <ThemeIcon size={20} />
            </button>
            <Link to="/colecciones" aria-label="Colección y ajustes" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:text-ink md:hidden">
              <Settings size={20} />
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4 md:pb-10">
          <div key={pathname} className="relative animate-page-in"><Outlet /></div>
        </main>
      </div>

      {!inForm && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
          {active >= 0 && !items[active].editor && (
            <span aria-hidden className="absolute top-0 h-0.5 rounded-full bg-orange transition-transform duration-300 ease-out"
              style={{ width: `${100 / items.length}%`, transform: `translateX(${active * 100}%) scaleX(.45)` }} />
          )}
          {items.map(({ to, label, Icon, end, editor }) =>
            editor ? (
              <NavLink key={to} to={to} aria-label="Agregar carro" className="flex flex-1 items-start justify-center">
                <span className="btn-primary -mt-5 flex h-14 w-14 items-center justify-center rounded-full ring-4 ring-bg transition active:scale-95">
                  <Plus size={28} strokeWidth={2.6} />
                </span>
              </NavLink>
            ) : (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? 'text-orange' : 'text-muted'}`}>
                <Icon size={22} strokeWidth={2.2} />{label}
              </NavLink>
            ),
          )}
        </nav>
      )}
    </div>
  )
}
