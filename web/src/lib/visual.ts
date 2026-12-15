import { norm } from './normalize'
import type { Car, NamedItem } from './types'

export type Rarity = 'sth' | 'th' | 'zamac' | 'premium' | 'mainline'

/** Rareza visible de un carro: casillas TH/STH primero, luego por el nombre de la línea de colección. */
export function rarities(car: Car, lines: NamedItem[]): Rarity[] {
  const out: Rarity[] = []
  if (car.is_sth) out.push('sth')
  else if (car.is_th) out.push('th')
  const line = norm(lines.find((l) => l.id === car.line_id)?.name)
  if (line.includes('zamac')) out.push('zamac')
  else if (/premium|carculture|rlc|realriders|silverseries|boulevard|elite/.test(line)) out.push('premium')
  else if (line.includes('mainline')) out.push('mainline')
  return out
}

// Colores comunes en español → hex para el punto de color. Si no se reconoce, no se muestra punto.
const COLORS: [RegExp, string][] = [
  [/negro|black/, '#111827'], [/blanco|white|perla/, '#f8fafc'], [/gris|plata|silver|plateado|zamac|cromad/, '#9ca3af'],
  [/rojo|red|carmesi|vino/, '#dc2626'], [/naranja|orange/, '#f97316'], [/amarill|yellow|dorado|oro|gold/, '#eab308'],
  [/verde|green|lima|oliva/, '#16a34a'], [/azul|blue|celeste|turquesa|cyan|aqua/, '#2563eb'], [/morado|purpura|violeta|purple|lila/, '#9333ea'],
  [/rosa|rosado|pink|fucsia|magenta/, '#ec4899'], [/cafe|marron|brown|bronce|cobre/, '#92400e'], [/beige|crema|arena/, '#d6c7a1'],
]
export function colorHex(color: string | null | undefined): string | null {
  const c = norm(color)
  if (!c) return null
  return COLORS.find(([re]) => re.test(c))?.[1] ?? null
}

export const vibrate = (ms = 40) => { try { navigator.vibrate?.(ms) } catch { /* sin vibración */ } }
