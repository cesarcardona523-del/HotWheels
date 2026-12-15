import './dev/maybeMock' // debe ir primero; vacío en producción
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { del, get, set } from 'idb-keyval'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { supabase } from './lib/supabase'

const DAY = 24 * 60 * 60 * 1000
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
      gcTime: 7 * DAY, // debe ser >= maxAge para que la copia local sobreviva
      networkMode: 'offlineFirst', // sin red: muestra lo guardado en vez de quedarse cargando
    },
  },
})

// Copia local en IndexedDB: la búsqueda funciona en la tienda aunque no haya señal.
const CACHE_KEY = 'dv.query-cache'
const persister = createAsyncStoragePersister({
  storage: { getItem: get, setItem: set, removeItem: del },
  key: CACHE_KEY,
  throttleTime: 1500,
})

// Al cerrar sesión no deben quedar datos ni fotos de esa cuenta en el teléfono.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    queryClient.clear()
    del(CACHE_KEY)
    navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_IMAGES' })
  }
})

// Service worker solo en producción (en desarrollo interferiría con la recarga en caliente).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* sin modo offline */ }) })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient}
      persistOptions={{
        persister,
        maxAge: 7 * DAY,
        buster: 'dv-1', // cambiar si cambia la forma de los datos guardados
        // No se guardan búsquedas de duplicados ni miembros: solo lo necesario para consultar.
        dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && !['dups', 'members'].includes(String(q.queryKey[0])) },
      }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </PersistQueryClientProvider>
  </StrictMode>,
)
