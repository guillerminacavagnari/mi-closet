import { useNavigate } from 'react-router-dom'
import Doll from '../components/Doll'
import { Empty } from '../components/ui'
import { outfitToLook, useStore } from '../lib/store'

export default function Favoritos() {
  const { outfits, items, doll, deleteOutfit } = useStore()
  const navigate = useNavigate()

  return (
    <div className="page">
      <h2 className="hand title">Mis looks favoritos 💖</h2>
      {outfits.length === 0 && (
        <Empty emoji="📒">
          <p className="hand big">Tu lookbook está vacío</p>
          <p>Guardá looks desde el Probador o desde Inspirame.</p>
        </Empty>
      )}
      <div className="masonry">
        {outfits.map((o, i) => {
          const look = outfitToLook(o, items)
          return (
            <div key={o.id} className="polaroid" style={{ ['--r' as string]: `${((i * 53) % 7) - 3}deg` }}>
              <div className="tape tape-top tape-lilac" />
              <button className="polaroid-doll" onClick={() => navigate('/probador', { state: { look } })}>
                <Doll config={doll} look={look} />
              </button>
              <div className="row between">
                <div className="polaroid-caption hand">{o.name ?? 'Mi look'}</div>
                <button
                  className="heart"
                  onClick={() => confirm('¿Borrar este look?') && deleteOutfit(o.id)}
                  aria-label="Borrar look"
                >
                  🗑️
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
