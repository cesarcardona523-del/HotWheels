// Búsqueda de imágenes con la API oficial de Brave Search (sin scraping).
// Secreto requerido: BRAVE_SEARCH_KEY. Si falta responde 501 y la app ofrece "Pegar URL".
import { createClient } from 'npm:@supabase/supabase-js@2'

// Clave pública: la nueva (sb_publishable_) si existe; la heredada "anon" solo como respaldo.
function publicKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}') as Record<string, string>
    const k = keys.default ?? Object.values(keys)[0]
    if (k) return k
  } catch { /* formato inesperado */ }
  return Deno.env.get('SUPABASE_ANON_KEY')!
}

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'No autenticado' }, 401)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, publicKey(), { global: { headers: { Authorization: auth } } })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return json({ error: 'Sesión inválida' }, 401)

  // Proveedor: Brave Search API (Google cerró Custom Search a proyectos nuevos).
  const key = Deno.env.get('BRAVE_SEARCH_KEY')
  if (!key) return json({ error: 'La búsqueda de imágenes no está configurada todavía. Usa "Pegar URL".', code: 'NOT_CONFIGURED' }, 501)

  let q = ''
  try { q = String((await req.json()).q ?? '').trim().slice(0, 120) } catch { /* cuerpo inválido */ }
  if (q.length < 2) return json({ error: 'Escribe el nombre del carro primero.' }, 400)

  const url = new URL('https://api.search.brave.com/res/v1/images/search')
  url.search = new URLSearchParams({ q, count: '20', safesearch: 'strict' }).toString()
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': key },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) {
    let msg = ''
    try { const b = await res.json(); msg = String(b?.error?.detail ?? b?.message ?? '') } catch { /* sin cuerpo */ }
    console.error('brave', res.status, msg)
    if (res.status === 429) return json({ error: 'Se alcanzó el límite de búsquedas por ahora. Intenta más tarde o usa "Pegar URL".' }, 429)
    return json({ error: `El buscador rechazó la búsqueda (${res.status}): ${msg.slice(0, 200)}` }, 502)
  }
  const data = await res.json()
  const items = (data.results ?? []).filter((it: Record<string, any>) => it.properties?.url).slice(0, 12).map((it: Record<string, any>) => ({
    url: it.properties.url,
    thumb: it.thumbnail?.src ?? it.properties.url,
    source: it.source ?? (it.url ? new URL(it.url).hostname : ''),
    page: it.url,
    title: it.title,
  }))
  return json({ items })
})
