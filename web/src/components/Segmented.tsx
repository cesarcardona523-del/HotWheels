import { motion } from 'motion/react'
import { useId } from 'react'

/** Control segmentado: la pastilla se desliza a la opción elegida. Con `clearable`, tocarla de nuevo la quita. */
export function Segmented<T extends string | boolean>({ label, value, options, onChange, clearable }: {
  label: string; value: T | null; options: readonly (readonly [T, string])[]; onChange: (v: T | null) => void; clearable?: boolean
}) {
  const id = useId()
  return (
    <div role="group" aria-label={label} className="flex w-full rounded-xl bg-surface2 p-1">
      {options.map(([v, l]) => {
        const on = v === value
        return (
          <button key={l} type="button" aria-pressed={on} onClick={() => onChange(on && clearable ? null : v)}
            className={`relative min-h-10 min-w-0 flex-1 rounded-lg px-1 text-sm transition-colors ${on ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>
            {on && <motion.span aria-hidden layoutId={id} className="segment-thumb absolute inset-0 rounded-lg" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className="relative">{l}</span>
          </button>
        )
      })}
    </div>
  )
}
