import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import Doll from '../components/Doll'
import { DEFAULT_DOLL } from '../lib/doll'

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + window.location.pathname } })
    setBusy(false)
    if (error) {
      setMsg(
        error.message.includes('Invalid login')
          ? 'Mail o contraseña incorrectos 🙈'
          : error.message.includes('not confirmed')
            ? 'Todavía no confirmaste tu mail 💌'
            : error.message,
      )
      return
    }
    if (mode === 'up' && !data.session) setMsg('¡Listo! Te mandamos un mail para confirmar tu cuenta 💌')
  }

  return (
    <div className="login">
      <h1 className="logo big">
        <span>Mi</span> Closet <span className="sparkle">✦</span>
      </h1>
      <p className="hand subtitle">tu armario, tu muñeca, tus looks</p>
      <div className="login-doll">
        <Doll config={DEFAULT_DOLL} />
        <span className="sticker s1">💖</span>
        <span className="sticker s2">⭐</span>
        <span className="sticker s3">🦋</span>
      </div>
      <form className="paper card form" onSubmit={submit}>
        <div className="tape tape-top" />
        <h2 className="hand">{mode === 'in' ? '¡Hola de nuevo!' : 'Creá tu closet'}</h2>
        <label>
          Mail
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          />
        </label>
        <button className="btn primary" disabled={busy}>
          {busy ? '...' : mode === 'in' ? 'Entrar ✨' : 'Crear cuenta 🎀'}
        </button>
        {msg && <p className="msg">{msg}</p>}
        <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? '¿No tenés cuenta? Creá una' : 'Ya tengo cuenta'}
        </button>
      </form>
    </div>
  )
}
