import { useEffect, useState } from 'react'
import Doll from '../components/Doll'
import { DOLL_OPTIONS, type DollConfig } from '../lib/doll'
import { useStore } from '../lib/store'

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="swatches">
      {colors.map((c) => (
        <button
          key={c}
          className={'swatch' + (value === c ? ' on' : '') + (c === 'none' ? ' none' : '')}
          style={c === 'none' ? undefined : { background: c }}
          onClick={() => onChange(c)}
          aria-label={c === 'none' ? 'Sin sombra' : c}
        />
      ))}
    </div>
  )
}

export default function Muneca() {
  const { doll, displayName, saveDoll, signOut, session } = useStore()
  const [c, setC] = useState<DollConfig>(doll)
  const [name, setName] = useState(displayName)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => setC(doll), [doll])
  useEffect(() => setName(displayName), [displayName])

  const set = <K extends keyof DollConfig>(k: K, v: DollConfig[K]) => setC((p) => ({ ...p, [k]: v }))

  const save = async () => {
    try {
      await saveDoll(c, name.trim())
      setMsg('¡Tu muñeca quedó guardada! 🎀')
      setTimeout(() => setMsg(null), 2200)
    } catch (e) {
      alert('No se pudo guardar: ' + (e as Error).message)
    }
  }

  return (
    <div className="page">
      <h2 className="hand title">Mi muñeca 🎀</h2>
      <div className="doll-editor">
        <div className="stage paper small-stage">
          <div className="tape tape-top tape-pink" />
          <Doll config={c} className="doll-mid" />
        </div>
        <div className="paper card editor-panel">
          <label>
            ¿Cómo te llamás?
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="tu nombre" />
          </label>
          <h3>Piel</h3>
          <Swatches colors={DOLL_OPTIONS.skin} value={c.skin} onChange={(v) => set('skin', v)} />
          <h3>Ojos</h3>
          <Swatches colors={DOLL_OPTIONS.eyes} value={c.eyes} onChange={(v) => set('eyes', v)} />
          <h3>Pelo</h3>
          <div className="chips">
            {DOLL_OPTIONS.hairStyle.map((h) => (
              <button key={h.id} className={'chip' + (c.hairStyle === h.id ? ' on' : '')} onClick={() => set('hairStyle', h.id)}>
                {h.label}
              </button>
            ))}
          </div>
          <Swatches colors={DOLL_OPTIONS.hairColor} value={c.hairColor} onChange={(v) => set('hairColor', v)} />
          <h3>Labios</h3>
          <Swatches colors={DOLL_OPTIONS.lips} value={c.lips} onChange={(v) => set('lips', v)} />
          <h3>Sombra</h3>
          <Swatches colors={DOLL_OPTIONS.eyeshadow} value={c.eyeshadow} onChange={(v) => set('eyeshadow', v)} />
          <h3>Anteojos</h3>
          <div className="chips">
            {DOLL_OPTIONS.glasses.map((g) => (
              <button key={g.id} className={'chip' + (c.glasses === g.id ? ' on' : '')} onClick={() => set('glasses', g.id)}>
                {g.label}
              </button>
            ))}
          </div>
          {c.glasses !== 'ninguno' && (
            <Swatches colors={DOLL_OPTIONS.glassesColor} value={c.glassesColor} onChange={(v) => set('glassesColor', v)} />
          )}
          <label className="switch">
            <input type="checkbox" checked={c.freckles} onChange={(e) => set('freckles', e.target.checked)} />
            <span>Pecas ✨</span>
          </label>
          <button className="btn primary wide" onClick={save}>Guardar mi muñeca 🎀</button>
        </div>
      </div>
      <p className="hint center">
        Sesión: {session?.user.email} ·{' '}
        <button className="link" onClick={signOut}>
          cerrar sesión
        </button>
      </p>
      {msg && <div className="toast">{msg}</div>}
    </div>
  )
}
