import { useEffect, useRef, useState } from 'react'
import { ScanBarcode, X } from 'lucide-react'
import { vibrate } from '../lib/visual'

type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
declare global { interface Window { BarcodeDetector?: new (o: { formats: string[] }) => Detector } }

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']

/**
 * Escáner de código de barras con la cámara trasera.
 * Usa BarcodeDetector nativo (Android/Chrome) y, si no existe (iPhone), ZXing cargado bajo demanda.
 */
export function Scanner({ onResult, onClose }: { onResult: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState('')

  useEffect(() => {
    let stream: MediaStream | null = null
    let stopped = false
    let stopZxing: (() => void) | undefined
    const done = (code: string) => {
      if (stopped) return
      stopped = true
      vibrate(60)
      onResult(code.trim())
    }

    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite usar la cámara.')
        if (window.BarcodeDetector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
          if (!video.current) return
          video.current.srcObject = stream
          await video.current.play()
          const det = new window.BarcodeDetector({ formats: FORMATS })
          const loop = async () => {
            if (stopped || !video.current) return
            try {
              const r = await det.detect(video.current)
              if (r[0]?.rawValue) return done(r[0].rawValue)
            } catch { /* cuadro no listo */ }
            setTimeout(loop, 180)
          }
          loop()
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser')
          const reader = new BrowserMultiFormatReader()
          const controls = await reader.decodeFromConstraints(
            { video: { facingMode: { ideal: 'environment' } }, audio: false },
            video.current!,
            (res) => { if (res) { controls.stop(); done(res.getText()) } },
          )
          stopZxing = () => controls.stop()
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : ''
        setError(/denied|permission|notallowed/i.test(msg)
          ? 'No diste permiso para usar la cámara. Actívalo en los ajustes del navegador o escribe el código abajo.'
          : 'No se pudo abrir la cámara. Escribe el código abajo.')
      }
    })()

    return () => {
      stopped = true
      stopZxing?.()
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [onResult])

  return (
    <div className="fixed inset-0 z-50 !m-0 flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Escanear código de barras">
      <div className="flex items-center justify-between px-4 pb-2 pt-[calc(.75rem+env(safe-area-inset-top))] text-white">
        <span className="flex items-center gap-2 font-display font-bold"><ScanBarcode size={20} /> Escanear código</span>
        <button className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10" aria-label="Cerrar" onClick={onClose}><X /></button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} className="h-full w-full object-cover" playsInline muted />
        {!error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-[80%] max-w-sm rounded-2xl border-2 border-orange shadow-[0_0_0_9999px_rgb(0_0_0/.45)]">
              <div className="mx-auto mt-[4.9rem] h-0.5 w-[90%] animate-pulse bg-orange" />
            </div>
          </div>
        )}
        {error && <p className="absolute inset-x-4 top-1/3 rounded-xl bg-white/10 p-4 text-center text-white">{error}</p>}
      </div>
      <form className="flex gap-2 bg-black p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        onSubmit={(e) => { e.preventDefault(); if (manual.trim()) onResult(manual.trim()) }}>
        <input className="field" inputMode="numeric" placeholder="O escribe el código" value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Código manual" />
        <button className="btn btn-primary shrink-0" disabled={!manual.trim()}>Buscar</button>
      </form>
    </div>
  )
}
