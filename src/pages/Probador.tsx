import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Doll from '../components/Doll'
import { Chips, Empty } from '../components/ui'
import { useStore } from '../lib/store'
import { SEASONS, STYLES, type Category, type Item, type Look } from '../lib/types'

type Slot = 'top' | 'bottom' | 'dress' | 'shoes' | 'outer'
const OPTIONAL: Slot[] = ['shoes', 'outer']

export default function Probador() {
  const { items, doll, saveOutfit } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const initial = (location.state as { look?: Look } | null)?.look

  const [filters, setFilters] = useState<string[]>([])
  const [mode, setMode] = useState<'separado' | 'vestido'>(initial?.dress ? 'vestido' : 'separado')
  const [sel, setSel] = useState<Record<Slot, string | null>>({
    top: initial?.top?.id ?? null,
    bottom: initial?.bottom?.id ?? null,
    dress: initial?.dress?.id ?? null,
    shoes: initial?.shoes?.id ?? null,
    outer: initial?.outer?.id ?? null,
  })
  const [locked, setLocked] = useState<Record<Slot, boolean>>({ top: false, bottom: false, dress: false, shoes: false, outer: false })
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    if (initial) navigate('.', { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lists = useMemo(() => {
    const styleF = filters.filter((f) => STYLES.includes(f))
    const seasonF = filters.filter((f) => SEASONS.includes(f))
    const match = (i: Item) =>
      (!styleF.length || i.styles.some((s) => styleF.includes(s))) &&
      (!seasonF.length || !i.seasons.length || i.seasons.some((s) => seasonF.includes(s)))
    const of = (c: Category) => items.filter((i) => i.category === c && match(i))
    return { top: of('top'), bottom: of('bottom'), dress: of('dress'), shoes: of('shoes'), outer: of('outer') }
  }, [items, filters])

  /** Prenda que se ve en cada lugar: la elegida (si sigue disponible) o la primera de la lista */
  const get = (slot: Slot): Item | undefined => {
    const id = sel[slot]
    const l = lists[slot]
    if (id) {
      const inList = l.find((i) => i.id === id)
      if (inList) return inList
      if (locked[slot]) return items.find((i) => i.id === id)
    }
    if (id === 'none' || slot === 'outer') return undefined // el abrigo arranca en "sin abrigo"
    return l[0]
  }

  const look: Look =
    mode === 'vestido'
      ? { dress: get('dress'), shoes: get('shoes'), outer: get('outer') }
      : { top: get('top'), bottom: get('bottom'), shoes: get('shoes'), outer: get('outer') }

  const step = (slot: Slot, d: number) => {
    const l = lists[slot]
    if (!l.length) return
    // las prendas opcionales tienen un lugar extra: "sin"
    const opts: (string | null)[] = [...(OPTIONAL.includes(slot) ? ['none'] : []), ...l.map((i) => i.id)]
    const cur = get(slot)?.id ?? 'none'
    const pos = Math.max(0, opts.indexOf(cur))
    setSel((p) => ({ ...p, [slot]: opts[(pos + d + opts.length) % opts.length] }))
  }

  const shuffle = () => {
    setSel((p) => {
      const next = { ...p }
      ;(['top', 'bottom', 'dress', 'shoes'] as Slot[]).forEach((s) => {
        if (locked[s] || !lists[s].length) return
        next[s] = lists[s][Math.floor(Math.random() * lists[s].length)].id
      })
      return next
    })
  }

  const save = async () => {
    const name = prompt('¿Cómo le ponemos a este look?', 'Mi look ✨')
    if (name === null) return
    try {
      await saveOutfit(look, name || 'Mi look ✨')
      setSavedMsg('¡Guardado en favoritos! 💖')
      setTimeout(() => setSavedMsg(null), 2200)
    } catch (e) {
      alert('No se pudo guardar: ' + (e as Error).message)
    }
  }

  if (!items.length)
    return (
      <div className="page">
        <Empty emoji="🪞">
          <p className="hand big">Primero subí algo de ropa</p>
          <p>Andá a tu closet y agregá prendas para probártelas acá.</p>
        </Empty>
      </div>
    )

  const row = (slot: Slot, label: string, y: string) => {
    const n = lists[slot].length
    return (
      <div className="arrows" style={{ top: y }}>
        <button className="arrow" onClick={() => step(slot, -1)} disabled={!n} aria-label={`${label} anterior`}>‹</button>
        <div className="arrow-right">
          <button
            className={'lock' + (locked[slot] ? ' on' : '')}
            onClick={() => setLocked((p) => ({ ...p, [slot]: !p[slot] }))}
            aria-label={locked[slot] ? `Destrabar ${label}` : `Trabar ${label}`}
          >
            {locked[slot] ? '🔒' : '🔓'}
          </button>
          <button className="arrow" onClick={() => step(slot, 1)} disabled={!n} aria-label={`${label} siguiente`}>›</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-head">
        <h2 className="hand title">Probador</h2>
        <div className="toggle">
          <button className={mode === 'separado' ? 'on' : ''} onClick={() => setMode('separado')}>👚+👖</button>
          <button className={mode === 'vestido' ? 'on' : ''} onClick={() => setMode('vestido')}>👗</button>
        </div>
      </div>
      <Chips options={[...STYLES, ...SEASONS]} value={filters} onChange={setFilters} />

      <div className="stage paper">
        <div className="tape tape-left" />
        <div className="tape tape-right" />
        <div className="doll-wrap">
          <Doll config={doll} look={look} className="doll-big" />
          {mode === 'separado' ? (
            <>
              {row('top', 'Arriba', '44%')}
              {row('bottom', 'Abajo', '70%')}
            </>
          ) : (
            row('dress', 'Vestido', '55%')
          )}
          {row('shoes', 'Zapatos', '90%')}
        </div>
        {mode === 'separado' && (!lists.top.length || !lists.bottom.length) && (
          <p className="hint center">
            {filters.length ? 'No hay prendas con esos filtros para ' : 'Todavía no tenés '}
            {!lists.top.length ? 'partes de arriba' : 'partes de abajo'} 🙈
          </p>
        )}
        {mode === 'vestido' && !lists.dress.length && <p className="hint center">No hay vestidos {filters.length ? 'con esos filtros' : 'todavía'} 🙈</p>}
      </div>

      <div className="outer-row paper">
        <button className="arrow sm" onClick={() => step('outer', -1)} disabled={!lists.outer.length}>‹</button>
        <span className="hand">🧥 Abrigo: {get('outer')?.name ?? (get('outer') ? 'sí' : 'sin abrigo')}</span>
        <button className="arrow sm" onClick={() => step('outer', 1)} disabled={!lists.outer.length}>›</button>
      </div>

      <div className="row gap actions">
        <button className="btn" onClick={shuffle}>🎲 Sorprendeme</button>
        <button className="btn primary grow" onClick={save}>💖 Guardar look</button>
      </div>
      {savedMsg && <div className="toast">{savedMsg}</div>}
    </div>
  )
}
