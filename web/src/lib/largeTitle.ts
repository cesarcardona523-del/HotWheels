import { useEffect, useRef, useSyncExternalStore } from 'react'

// Título grande que, al salir de la pantalla, pasa a la barra superior.
let current: string | null = null
const subs = new Set<() => void>()
const publish = (t: string | null) => { if (t !== current) { current = t; subs.forEach((f) => f()) } }

/** Poner la ref en el <h1> de la página. */
export function useLargeTitle(title: string) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => publish(!e.isIntersecting && e.boundingClientRect.top < 60 ? title : null), { rootMargin: '-60px 0px 0px 0px' })
    io.observe(el)
    return () => { io.disconnect(); publish(null) }
  }, [title])
  return ref
}

export const useCollapsedTitle = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb) } }, () => current)
