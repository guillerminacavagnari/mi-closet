import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { CATEGORIES, SEASONS, STYLES, type Category, type Item } from '../lib/types'
import ItemForm from '../components/ItemForm'
import { Chips, Empty, Sheet } from '../components/ui'

export default function Closet() {
  const { items, loading, displayName } = useStore()
  const [cat, setCat] = useState<Category | 'all'>('all')
  const [filters, setFilters] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)

  const shown = useMemo(
    () =>
      items.filter(
        (i) =>
          (cat === 'all' || i.category === cat) &&
          filters.every((f) => i.styles.includes(f) || i.seasons.includes(f)),
      ),
    [items, cat, filters],
  )

  return (
    <div className="page">
      <div className="page-head">
        <h2 className="hand title">{displayName ? `El closet de ${displayName}` : 'Mi closet'}</h2>
        <span className="counter">{items.length} prendas</span>
      </div>

      <div className="tabs-scroll">
        <button className={'tab' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>🌈 Todo</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={'tab' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>
      <Chips options={[...STYLES, ...SEASONS]} value={filters} onChange={setFilters} />

      {!loading && items.length === 0 && (
        <Empty emoji="🧺">
          <p className="hand big">¡Tu closet está vacío!</p>
          <p>Tocá el <b>+</b> para subir tu primera prenda.</p>
        </Empty>
      )}
      {items.length > 0 && shown.length === 0 && (
        <Empty emoji="🔍">
          <p>No hay prendas con esos filtros.</p>
        </Empty>
      )}

      <div className="collage">
        {shown.map((i, idx) => (
          <button
            key={i.id}
            className="cutout"
            style={{ ['--r' as string]: `${((idx * 37) % 9) - 4}deg` }}
            onClick={() => setEditing(i)}
          >
            {i.url ? <img src={i.url} alt={i.name ?? ''} loading="lazy" /> : <span>👕</span>}
            {i.favorite && <span className="fav">💖</span>}
            {i.name && <span className="label hand">{i.name}</span>}
          </button>
        ))}
      </div>

      <button className="fab" onClick={() => setAdding(true)} aria-label="Agregar prenda">+</button>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Nueva prenda">
        <ItemForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Editar prenda">
        {editing && <ItemForm key={editing.id} item={editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  )
}
