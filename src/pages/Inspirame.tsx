import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Doll from '../components/Doll'
import { Empty } from '../components/ui'
import { useStore } from '../lib/store'
import { parseQuery, recommend, type ScoredLook } from '../lib/recommend'
import { currentSeason } from '../lib/types'

const QUICK = [
  { q: 'cumpleaños', emoji: '🎂' },
  { q: 'elegante', emoji: '🥂' },
  { q: 'casual', emoji: '☕' },
  { q: 'oficina', emoji: '💼' },
  { q: 'cita', emoji: '💘' },
  { q: 'playa', emoji: '🏖️' },
  { q: 'frío', emoji: '❄️' },
  { q: 'gym', emoji: '🏋️‍♀️' },
]

const TAPES = ['tape-pink', 'tape-blue', 'tape-yellow', 'tape-mint', 'tape-lilac']

export default function Inspirame() {
  const { items, doll, saveOutfit } = useStore()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [search, setSearch] = useState<string | null>(null)
  const [seed, setSeed] = useState(0)
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set())

  const query = useMemo(() => {
    if (search === null) return null
    const q = parseQuery(search)
    if (!q.season) q.season = currentSeason()
    return q
  }, [search])

  const results: ScoredLook[] = useMemo(
    () => (query ? recommend(items, query) : []),
    // seed fuerza nuevas combinaciones
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, query, seed],
  )

  const go = (q: string) => {
    setText(q)
    setSearch(q)
    setSeed((s) => s + 1)
    setSavedIds(new Set())
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim()) go(text.trim())
  }

  const save = async (r: ScoredLook, i: number) => {
    try {
      await saveOutfit(r.look, search ? `Look para ${search}` : 'Mi look ✨', search ?? undefined)
      setSavedIds((s) => new Set(s).add(i))
    } catch (e) {
      alert('No se pudo guardar: ' + (e as Error).message)
    }
  }

  const hasBasics = items.some((i) => i.category === 'dress') || (items.some((i) => i.category === 'top') && items.some((i) => i.category === 'bottom'))

  return (
    <div className="page">
      <h2 className="hand title">¿Qué me pongo? ✨</h2>
      <form className="search paper" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="ej: cumpleaños a la noche, algo rosa…"
          enterKeyHint="search"
        />
        <button className="btn primary">Buscar</button>
      </form>
      <div className="chips">
        {QUICK.map((x) => (
          <button key={x.q} className="chip" onClick={() => go(x.q)}>
            {x.emoji} {x.q}
          </button>
        ))}
      </div>

      {!hasBasics && (
        <Empty emoji="🧚‍♀️">
          <p className="hand big">Necesito más ropa para inspirarme</p>
          <p>Subí al menos una parte de arriba y una de abajo (o un vestido).</p>
        </Empty>
      )}

      {query && hasBasics && (
        <>
          <p className="hint">
            Buscando: {query.styles.length ? query.styles.join(', ') : 'lo que mejor combine'} · {query.season}
            {query.colors.length ? ` · ${query.colors.join(', ')}` : ''}
          </p>
          {results.length === 0 && <Empty emoji="🙈"><p>No encontré combinaciones.</p></Empty>}
          <div className="masonry">
            {results.map((r, i) => (
              <div key={`${seed}-${i}`} className="polaroid" style={{ ['--r' as string]: `${((i * 53) % 7) - 3}deg` }}>
                <div className={`tape tape-top ${TAPES[i % TAPES.length]}`} />
                <button className="polaroid-doll" onClick={() => navigate('/probador', { state: { look: r.look } })}>
                  <Doll config={doll} look={r.look} />
                </button>
                <div className="polaroid-caption hand">{r.reasons[0] ?? '¡lindo combo!'}</div>
                <div className="row between">
                  <small>{r.reasons.slice(1).join(' · ')}</small>
                  <button className="heart" onClick={() => save(r, i)} disabled={savedIds.has(i)} aria-label="Guardar">
                    {savedIds.has(i) ? '💖' : '🤍'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {results.length > 0 && (
            <button className="btn wide" onClick={() => setSeed((s) => s + 1)}>🔄 Mostrame otras</button>
          )}
        </>
      )}
    </div>
  )
}
