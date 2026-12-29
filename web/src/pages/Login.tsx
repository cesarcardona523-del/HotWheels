import { useState, type FormEvent } from 'react'
import { errorMessage, isConfigured, supabase } from '../lib/supabase'
import { Logo } from '../components/Logo'

export function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [waves, setWaves] = useState(0) // cuántas veces cambió de paso (la ola no corre al abrir la página)

  async function sendCode(e?: FormEvent) {
    e?.preventDefault()
    setError(null)
    const clean = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return setError('Escribe un correo válido.')
    setBusy(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true, emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    if (error) return setError(error.status === 429 ? 'Demasiados intentos. Espera un minuto.' : errorMessage(error))
    setEmail(clean)
    setStep('code'); setWaves((w) => w + 1)
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError('Código incorrecto o vencido. Pide uno nuevo.')
  }

  return (
    <div className="grid-bg flex min-h-dvh items-center justify-center px-4 py-[max(1rem,env(safe-area-inset-top))]">
      <div className="w-full max-w-sm">
        <h1 className="mb-4 animate-float"><Logo size="lg" /></h1>
        <p className="mb-6 text-muted">Tu garaje de autos a escala. Consulta en segundos si ya lo tienes y no compres repetidos.</p>
        {!isConfigured && (
          <div className="card mb-4 border-danger/40 p-3 text-sm text-danger" role="alert">
            Falta configurar Supabase: crea <code>web/.env.local</code> con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (ver README).
          </div>
        )}
        <div className="relative overflow-hidden rounded-2xl">
        {waves > 0 && (
          // Ola naranja que barre la tarjeta de abajo hacia arriba al cambiar de paso.
          <svg key={waves} aria-hidden viewBox="0 0 100 140" preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -bottom-1/4 z-10 h-[150%] w-full animate-wave">
            <defs><linearGradient id="wv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff7b00" /><stop offset="1" stopColor="#ff3d00" /></linearGradient></defs>
            <path d="M0 20 C 20 0, 35 35, 55 18 S 85 2, 100 16 L100 124 C 80 140, 65 108, 45 124 S 15 138, 0 122 Z" fill="url(#wv)" />
          </svg>
        )}
        {step === 'email' ? (
          <form key="email" onSubmit={sendCode} className="card relative animate-page-in space-y-4 p-5" style={{ animationDelay: waves ? '280ms' : '0ms' }}>
            <div>
              <label className="label" htmlFor="email">Correo electrónico</label>
              <input id="email" className="field" type="email" inputMode="email" autoComplete="email" autoFocus
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" required />
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <button className="btn btn-primary w-full" disabled={busy || !isConfigured}>{busy ? 'Enviando…' : 'Enviarme un código'}</button>
            <p className="text-xs text-muted">Sin contraseña. Te enviaremos un código (y un enlace) a tu correo.</p>
          </form>
        ) : (
          <form key="code" onSubmit={verify} className="card relative animate-page-in space-y-4 p-5" style={{ animationDelay: '280ms' }}>
            <p className="text-sm text-muted">Enviamos un código a <b className="text-ink">{email}</b>. Escríbelo aquí o abre el enlace del correo en este mismo navegador.</p>
            <div>
              <label className="label" htmlFor="code">Código</label>
              <input id="code" className="field text-center text-2xl tracking-[.4em]" inputMode="numeric" autoComplete="one-time-code"
                autoFocus maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <button className="btn btn-primary w-full" disabled={busy || code.length < 6}>{busy ? 'Verificando…' : 'Entrar'}</button>
            <div className="flex justify-between text-sm">
              <button type="button" className="text-blue" onClick={() => { setStep('email'); setCode(''); setWaves((w) => w + 1) }}>Cambiar correo</button>
              <button type="button" className="text-blue" disabled={busy} onClick={() => sendCode()}>Reenviar código</button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  )
}
