import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, Heart, LayoutGrid, Moon, Plus, Search, Settings, Sun, SunMoon, WifiOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCollapsedTitle } from '../lib/largeTitle'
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
  const collapsed = useCollapsedTitle()
  const items = NAV.filter((n) => !n.editor || canEdit)
  // En el formulario la barra inferior se reemplaza por los botones Guardar/Cancelar.
  const { pathname } = useLocation()
  const inForm = /^\/(nuevo|carro\/[^/]+\/editar)$/.test(pathname)
  // Pestaña activa para la pastilla que se desliza (-1 si la página no está en la barra).
  const active = items.findIndex((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-line p-4 md:flex">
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
        <header className={`glass sticky top-0 z-20 border-b pt-[env(safe-area-inset-top)] transition-colors ${collapsed ? 'border-line' : 'border-transparent'}`}>
          <div className="flex h-14 items-center gap-2 px-4">
            <Link to="/" aria-label="Inicio" className="md:hidden"><LogoMark className="h-9 w-9 shrink-0" /></Link>
            <div className="relative h-11 min-w-0 flex-1">
              <AnimatePresence initial={false}>
                <motion.div key={collapsed ? 'titulo' : 'coleccion'} className="absolute inset-0 flex items-center"
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .18 }}>
                  {collapsed ? <span aria-hidden className="truncate text-[17px] font-semibold">{collapsed}</span> :
                    collections.length > 1 ? (
                      <select aria-label="Colección actual" className="h-11 min-w-0 max-w-full truncate bg-transparent text-[17px] font-semibold" value={current?.id ?? ''}
                        onChange={(e) => { setCurrentId(e.target.value); nav('/') }}>
                        {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    ) : <span className="truncate text-[17px] font-semibold">{current?.name}</span>}
                </motion.div>
              </AnimatePresence>
            </div>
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
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-3 md:pb-10">
          <div key={pathname} className="relative animate-page-in"><Outlet /></div>
        </main>
      </div>

      {!inForm && (
        <nav aria-label="Principal" className="glass glass-float fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md rounded-full p-1 md:hidden">
          {items.map(({ to, label, Icon, end }, i) => (
            <NavLink key={to} to={to} end={end}
              className={`relative flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold ${i === active ? 'text-orange' : 'text-ink/75'}`}>
              {i === active && <motion.span aria-hidden layoutId="tab" className="absolute inset-0 rounded-full bg-ink/10" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Icon className="relative" size={23} strokeWidth={2} /><span className="relative">{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
