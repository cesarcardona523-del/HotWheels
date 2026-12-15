/* Diecast Vault · service worker
   - App (HTML/JS/CSS): red primero para el HTML, caché para los archivos con hash.
   - Fotos del bucket privado: se guardan con la URL SIN el token firmado, así la misma
     foto sirve aunque el token cambie o caduque, y está disponible sin señal.
   - Nunca guarda llamadas a la API (datos): de eso se encarga la copia en IndexedDB. */
const SHELL = 'dv-shell-v1'
const IMAGES = 'dv-images-v1'
const MAX_IMAGES = 600

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png'])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL, IMAGES].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('message', (e) => {
  if (e.data?.type === 'CLEAR_IMAGES') e.waitUntil(caches.delete(IMAGES))
})

const imageKey = (url) => url.origin + url.pathname // sin ?token=

async function trim() {
  const c = await caches.open(IMAGES)
  const keys = await c.keys()
  for (let i = 0; i < keys.length - MAX_IMAGES; i++) await c.delete(keys[i])
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Fotos firmadas del bucket de la app
  if (url.pathname.includes('/storage/v1/object/sign/hw-car-images/')) {
    e.respondWith((async () => {
      const c = await caches.open(IMAGES)
      const hit = await c.match(imageKey(url))
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) { await c.put(imageKey(url), res.clone()); trim() }
      return res
    })())
    return
  }
  if (url.origin !== self.location.origin) return // API, fuentes y demás: sin tocar

  // Navegación: red primero, si falla la app guardada
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(SHELL).then((c) => c.put('/', copy)); return res
    }).catch(() => caches.match('/')))
    return
  }
  // Archivos con hash: caché primero
  if (url.pathname.startsWith('/assets/') || /\.(png|svg|webmanifest|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)) }
      return res
    })))
  }
})
