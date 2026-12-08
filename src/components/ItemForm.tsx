import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, COLORS, PATTERNS, SEASONS, STYLES, currentSeason, type Category, type Item } from '../lib/types'
import { analyzeColors, prepareImage, removeBackground } from '../lib/images'
import { useStore } from '../lib/store'
import { Chips, ColorDot } from './ui'

interface Props {
  item?: Item
  onDone: () => void
}

export default function ItemForm({ item, onDone }: Props) {
  const { addItem, updateItem, deleteItem } = useStore()
  const [file, setFile] = useState<File | null>(null)
  const [processed, setProcessed] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(item?.url ?? null)
  const [cutout, setCutout] = useState(true)
  const [status, setStatus] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [category, setCategory] = useState<Category[]>(item ? [item.category] : [])
  const [name, setName] = useState(item?.name ?? '')
  const [colors, setColors] = useState<string[]>(item?.colors ?? [])
  const [seasons, setSeasons] = useState<string[]>(item?.seasons ?? [currentSeason()])
  const [styles, setStyles] = useState<string[]>(item?.styles ?? [])
  const [pattern, setPattern] = useState<string[]>([item?.pattern ?? 'liso'])
  const [tags, setTags] = useState((item?.tags ?? []).join(', '))
  const [favorite, setFavorite] = useState(item?.favorite ?? false)

  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  // procesar la foto cuando cambia el archivo o el modo de recorte
  useEffect(() => {
    if (!file) return
    let cancelled = false
    ;(async () => {
      try {
        setProcessed(null)
        let blob: Blob = file
        if (cutout) {
          setStatus('Recortando tu prenda ✂️ (la primera vez tarda un poquito)')
          blob = await removeBackground(file, (pct) => !cancelled && setStatus(`Preparando la tijera mágica… ${pct}%`))
        }
        setStatus('Achicando la foto…')
        const ready = await prepareImage(blob)
        if (cancelled) return
        setProcessed(ready)
        setPreview((old) => {
          if (old?.startsWith('blob:')) URL.revokeObjectURL(old)
          return URL.createObjectURL(ready)
        })
        const guess = await analyzeColors(ready)
        if (cancelled) return
        setColors(guess.colors)
        setHint(
          guess.looksPatterned
            ? `Detecté ${guess.colors.join(' y ')}. ¿Puede ser que sea estampada? 👀`
            : `Detecté ${guess.colors.join(' y ')} 🎨 (podés cambiarlo)`,
        )
        setStatus(null)
      } catch (e) {
        console.error(e)
        if (!cancelled) setStatus(cutout ? 'No pude recortarla 😿 Probá sin recorte.' : 'No pude leer la foto 😿')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [file, cutout])

  const pick = (f?: File) => {
    if (f) setFile(f)
  }

  const canSave = category.length === 1 && (item || processed) && !saving

  const save = async () => {
    if (!canSave) return
    setSaving(true)
    const data = {
      category: category[0],
      name: name.trim() || null,
      colors,
      seasons,
      styles,
      pattern: pattern[0] ?? 'liso',
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      favorite,
    }
    try {
      if (item) await updateItem(item.id, data)
      else await addItem(data, processed!)
      onDone()
    } catch (e) {
      alert('Uy, no se pudo guardar: ' + (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!item || !confirm('¿Borrar esta prenda de tu closet?')) return
    await deleteItem(item)
    onDone()
  }

  return (
    <div className="item-form">
      {!item && (
        <>
          <input ref={cameraRef} hidden type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
          <input ref={galleryRef} hidden type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
        </>
      )}

      <div className="photo-zone">
        {preview ? (
          <img src={preview} alt="" className="photo-preview" />
        ) : (
          <div className="photo-placeholder hand">¡subí una foto de tu prenda! 📸</div>
        )}
        {status && <div className="photo-status">{status}</div>}
      </div>

      {!item && (
        <div className="row gap">
          <button type="button" className="btn" onClick={() => cameraRef.current?.click()}>📷 Sacar foto</button>
          <button type="button" className="btn" onClick={() => galleryRef.current?.click()}>🖼️ Galería</button>
        </div>
      )}
      {!item && (
        <label className="switch">
          <input type="checkbox" checked={cutout} onChange={(e) => setCutout(e.target.checked)} />
          <span>Quitar el fondo automáticamente ✂️</span>
        </label>
      )}
      {hint && <p className="hint">{hint}</p>}

      <h3>¿Qué es?</h3>
      <Chips
        options={CATEGORIES.map((c) => c.id)}
        value={category}
        onChange={(v) => setCategory(v as Category[])}
        multi={false}
        render={(id) => {
          const c = CATEGORIES.find((x) => x.id === id)!
          return `${c.emoji} ${c.label}`
        }}
      />

      <h3>Nombre <small>(opcional)</small></h3>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ej: remera blanca de algodón" />

      <h3>Colores</h3>
      <Chips
        options={COLORS.map((c) => c.id)}
        value={colors}
        onChange={setColors}
        render={(id) => (
          <>
            <ColorDot id={id} /> {id}
          </>
        )}
      />

      <h3>Estampado</h3>
      <Chips options={PATTERNS} value={pattern} onChange={(v) => setPattern(v.length ? v : ['liso'])} multi={false} />

      <h3>Temporada</h3>
      <Chips options={SEASONS} value={seasons} onChange={setSeasons} />

      <h3>Estilo</h3>
      <Chips options={STYLES} value={styles} onChange={setStyles} />

      <h3>Etiquetas extra <small>(separadas por coma)</small></h3>
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ej: regalo de mamá, para salir" />

      <label className="switch">
        <input type="checkbox" checked={favorite} onChange={(e) => setFavorite(e.target.checked)} />
        <span>Es de mis favoritas 💖</span>
      </label>

      <div className="row gap sticky-actions">
        {item && (
          <button type="button" className="btn danger" onClick={remove}>🗑️ Borrar</button>
        )}
        <button type="button" className="btn primary grow" disabled={!canSave} onClick={save}>
          {saving ? 'Guardando…' : item ? 'Guardar cambios' : 'Agregar al closet ✨'}
        </button>
      </div>
      {!category.length && <p className="hint center">Elegí qué tipo de prenda es para poder guardarla</p>}
    </div>
  )
}
