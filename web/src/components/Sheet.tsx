import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

const SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const

/** Hoja que sube desde abajo (centrada en computador). Se cierra arrastrándola, tocando afuera o con Escape. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return <AnimatePresence>{open && <Panel key="hoja" onClose={onClose} title={title}>{children}</Panel>}</AnimatePresence>
}

function Panel({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const drag = useDragControls()
  const titleId = useId()

  // <dialog> nativo: deja el resto de la página inactivo y retiene el foco dentro de la hoja.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    if (!dialog.current?.open) dialog.current?.showModal()
    panel.current?.focus({ preventScroll: true })
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; before?.focus({ preventScroll: true }) }
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby={titleId} className="sheet" onCancel={(e) => { e.preventDefault(); onClose() }}>
      <motion.div aria-hidden className="absolute inset-0 bg-black/45" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }} />
      <motion.div ref={panel} tabIndex={-1}
        className="relative flex max-h-[90dvh] w-full flex-col rounded-t-[1.75rem] bg-surface text-ink shadow-2xl outline-none md:max-w-md md:rounded-[1.75rem]"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={SPRING}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose() }}>
        <div className="shrink-0 cursor-grab touch-none px-4 pb-2 pt-2.5" onPointerDown={(e) => drag.start(e)}>
          <div aria-hidden className="mx-auto mb-2 h-[5px] w-9 rounded-full bg-muted/40" />
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-xl font-bold">{title}</h2>
            <button type="button" className="-mr-2 min-h-11 px-2 font-semibold text-orange" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>Cerrar</button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2">{children}</div>
      </motion.div>
    </dialog>
  )
}
