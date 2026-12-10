import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chips, Empty, Sheet } from '../components/ui'
import { CATEGORIES } from '../lib/types'
import {
  SHARED_KEY,
  deleteWish,
  extractUrl,
  fetchPreview,
  formatPrice,
  loadWishlist,
  saveWish,
  uploadWishPhoto,
  type WishInput,
  type WishItem,
} from '../lib/wishlist'

const TAPES = ['tape-pink', 'tape-blue', 'tape-yellow', 'tape-mint', 'tape-lilac']
type View = 'quiero' | 'comprado' | 'todo'

function Hearts({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <span className="hearts" aria-label={`Prioridad ${value} de 3`}>
      {[1, 2, 3].map((n) =>
        onChange ? (
          <button key={n} type="button" onClick={() => onChange(n)} aria-label={`Prioridad ${n}`}>
            {n <= value ? '💖' : '🤍'}
          </button>
        ) : (
          <span key={n}>{n <= value ? '💖' : '🤍'}</span>
        ),
      )}
    </span>
  )
}

export default function Wishlist() {
  const [list, setList] = useState<WishItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<View>('quiero')
  const [editing, setEditing] = useState<WishItem | 'new' | null>(null)
  const [sharedText, setSharedText] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setList(await loadWishlist())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
    // ¿llegó algo con "Compartir" desde Pinterest u otra app?
    const shared = sessionStorage.getItem(SHARED_KEY)
    if (shared) {
      sessionStorage.removeItem(SHARED_KEY)
      setSharedText(shared)
      setEditing('new')
    }
  }, [reload])

  const shown = useMemo(
    () => list.filter((w) => (view === 'todo' ? true : view === 'comprado' ? w.bought : !w.bought)),
    [list, view],
  )

  const totals = useMemo(() => {
    const pending = list.filter((w) => !w.bought && w.price != null)
    const by = new Map<string, number>()
    pending.forEach((w) => by.set(w.currency, (by.get(w.currency) ?? 0) + w.price!))
    return [...by.entries()].map(([c, v]) => formatPrice(v, c)).join(' + ')
  }, [list])

  return (
    <div className="page">
      <div className="page-head">
        <h2 className="hand title">Mi wishlist 🛍️</h2>
        {totals && <span className="counter">Total: {totals}</span>}
      </div>

      <div className="tabs-scroll">
        {(['quiero', 'comprado', 'todo'] as View[]).map((v) => (
          <button key={v} className={'tab' + (view === v ? ' on' : '')} onClick={() => setView(v)}>
            {v === 'quiero' ? '✨ Lo quiero' : v === 'comprado' ? '🎉 Comprado' : '🌈 Todo'}
          </button>
        ))}
      </div>

      {error && <p className="msg">No pude cargar tu wishlist: {error}</p>}
      {!loading && !error && list.length === 0 && (
        <Empty emoji="🛍️">
          <p className="hand big">¡Tu wishlist está vacía!</p>
          <p>
            Tocá el <b>+</b> y pegá un link de una tienda o de Pinterest, o subí una captura.
          </p>
        </Empty>
      )}
      {list.length > 0 && shown.length === 0 && (
        <Empty emoji={view === 'comprado' ? '🛒' : '🎉'}>
          <p>{view === 'comprado' ? 'Todavía no compraste nada de la lista.' : '¡Ya compraste todo lo que querías!'}</p>
        </Empty>
      )}

      <div className="masonry">
        {shown.map((w, i) => (
          <div
            key={w.id}
            className={'polaroid wish' + (w.bought ? ' bought' : '')}
            style={{ ['--r' as string]: `${((i * 53) % 7) - 3}deg` }}
          >
            <div className={`tape tape-top ${TAPES[i % TAPES.length]}`} />
            <button className="wish-img" onClick={() => setEditing(w)}>
              {w.display ? (
                <img src={w.display} alt={w.title ?? ''} loading="lazy" referrerPolicy="no-referrer" />
              ) : (
                <span className="wish-noimg">🛍️</span>
              )}
              {w.bought && <span className="stamp">¡COMPRADO!</span>}
            </button>
            {w.price != null && <span className="price-tag">{formatPrice(w.price, w.currency)}</span>}
            <div className="polaroid-caption hand">{w.title ?? 'Sin nombre'}</div>
            <div className="row between">
              <Hearts value={w.priority} />
              {w.url && (
                <a className="wish-link" href={w.url} target="_blank" rel="noopener noreferrer">
                  {w.store ?? 'ver'} ↗
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <button className="fab" onClick={() => setEditing('new')} aria-label="Agregar a la wishlist">+</button>

      <Sheet
        open={!!editing}
        onClose={() => {
          setEditing(null)
          setSharedText(null)
        }}
        title={editing === 'new' ? 'Algo que quiero ✨' : 'Editar deseo'}
      >
        {editing && (
          <WishForm
            key={editing === 'new' ? 'new' : editing.id}
            item={editing === 'new' ? undefined : editing}
            shared={sharedText}
            onDone={() => {
              setEditing(null)
              setSharedText(null)
              reload()
            }}
          />
        )}
      </Sheet>
    </div>
  )
}

function WishForm({ item, shared, onDone }: { item?: WishItem; shared: string | null; onDone: () => void }) {
  const [url, setUrl] = useState(item?.url ?? '')
  const [title, setTitle] = useState(item?.title ?? '')
  const [imageUrl, setImageUrl] = useState(item?.image_url ?? null)
  const [imagePath, setImagePath] = useState(item?.image_path ?? null)
  const [preview, setPreview] = useState<string | null>(item?.display ?? null)
  const [price, setPrice] = useState(item?.price != null ? String(item.price) : '')
  const [currency, setCurrency] = useState(item?.currency ?? 'ARS')
  const [store, setStore] = useState(item?.store ?? '')
  const [category, setCategory] = useState<string[]>(item?.category ? [item.category] : [])
  const [priority, setPriority] = useState(item?.priority ?? 2)
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [bought, setBought] = useState(item?.bought ?? false)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const readLink = useCallback(async (link: string) => {
    const clean = link.trim()
    if (!/^https?:\/\//i.test(clean)) {
      setStatus('Pegá un link que empiece con https://')
      return
    }
    setStatus('Mirando el link… 🔍')
    const p = await fetchPreview(clean)
    if (p.error) {
      setStatus(`No pude leer el link (${p.error}). Completalo a mano o subí una captura 📸`)
      return
    }
    if (p.url) setUrl(p.url)
    if (p.title) setTitle((t) => t || p.title!.slice(0, 120))
    if (p.image) {
      setImageUrl(p.image)
      setImagePath(null)
      setPreview(p.image)
    }
    if (p.store) setStore((s) => s || p.store!)
    if (p.price) setPrice((v) => v || String(p.price))
    if (p.currency) setCurrency(p.currency.toUpperCase() === 'USD' ? 'USD' : p.currency.toUpperCase() === 'EUR' ? 'EUR' : 'ARS')
    setStatus(p.image || p.title ? '¡Listo! Revisá que esté todo bien ✨' : 'Encontré poco en ese link, completalo a mano 🙈')
  }, [])

  // si vino compartido desde otra app, leemos el link solo
  useEffect(() => {
    if (!shared) return
    const link = extractUrl(shared)
    if (link) {
      setUrl(link)
      readLink(link)
    } else setTitle(shared.slice(0, 120))
  }, [shared, readLink])

  const onPhoto = async (f?: File) => {
    if (!f) return
    setBusy(true)
    setStatus('Subiendo la foto… 📸')
    try {
      const path = await uploadWishPhoto(f)
      setImagePath(path)
      setImageUrl(null)
      setPreview(URL.createObjectURL(f))
      setStatus(null)
    } catch (e) {
      setStatus('No se pudo subir la foto: ' + (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    const n = Number(price.replace(/\./g, '').replace(',', '.'))
    const input: WishInput = {
      title: title.trim() || null,
      url: url.trim() || null,
      image_url: imageUrl,
      image_path: imagePath,
      price: price.trim() && Number.isFinite(n) ? n : null,
      currency,
      store: store.trim() || null,
      category: category[0] ?? null,
      notes: notes.trim() || null,
      priority,
      bought,
    }
    try {
      await saveWish(input, item?.id)
      onDone()
    } catch (e) {
      alert('Uy, no se pudo guardar: ' + (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!item || !confirm('¿Sacar esto de tu wishlist?')) return
    await deleteWish(item)
    onDone()
  }

  return (
    <div className="item-form">
      <input ref={fileRef} hidden type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} />

      <h3>Link de la tienda o de Pinterest</h3>
      <div className="row gap">
        <input
          className="grow"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
        />
        <button type="button" className="btn" onClick={() => readLink(url)} disabled={!url.trim()}>
          ✨ Traer
        </button>
      </div>

      <div className="photo-zone">
        {preview ? (
          <img src={preview} alt="" className="photo-preview" referrerPolicy="no-referrer" />
        ) : (
          <div className="photo-placeholder hand">pegá un link o subí una foto 💌</div>
        )}
        {status && <div className="photo-status">{status}</div>}
      </div>
      <button type="button" className="btn wide" onClick={() => fileRef.current?.click()} disabled={busy}>
        🖼️ {preview ? 'Cambiar foto' : 'Subir foto o captura'}
      </button>

      <h3>¿Qué es?</h3>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ej: campera de cuero, botas texanas" />

      <h3>Precio</h3>
      <div className="row gap">
        <input className="grow" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="ej: 45000" />
        <div className="toggle">
          {['ARS', 'USD'].map((c) => (
            <button key={c} type="button" className={currency === c ? 'on' : ''} onClick={() => setCurrency(c)}>
              {c === 'ARS' ? '$' : 'US$'}
            </button>
          ))}
        </div>
      </div>

      <h3>Tienda</h3>
      <input value={store} onChange={(e) => setStore(e.target.value)} placeholder="ej: Zara, feria, Mercado Libre" />

      <h3>Tipo de prenda</h3>
      <Chips
        options={CATEGORIES.map((c) => c.id)}
        value={category}
        onChange={setCategory}
        multi={false}
        render={(id) => {
          const c = CATEGORIES.find((x) => x.id === id)!
          return `${c.emoji} ${c.label}`
        }}
      />

      <h3>¿Cuánto lo querés?</h3>
      <Hearts value={priority} onChange={setPriority} />

      <h3>Notas</h3>
      <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ej: talle M, esperar al hot sale" />

      {item && (
        <label className="switch">
          <input type="checkbox" checked={bought} onChange={(e) => setBought(e.target.checked)} />
          <span>¡Ya lo compré! 🎉</span>
        </label>
      )}

      <div className="row gap sticky-actions">
        {item && (
          <button type="button" className="btn danger" onClick={remove}>🗑️</button>
        )}
        <button type="button" className="btn primary grow" disabled={busy || (!title.trim() && !preview && !url.trim())} onClick={save}>
          {busy ? 'Un segundo…' : item ? 'Guardar cambios' : 'Agregar a mi wishlist 💖'}
        </button>
      </div>
    </div>
  )
}
