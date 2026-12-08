import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, BUCKET } from './supabase'
import type { Item, Look, Outfit } from './types'
import { DEFAULT_DOLL, type DollConfig } from './doll'

interface Store {
  session: Session | null
  loading: boolean
  items: Item[]
  outfits: Outfit[]
  doll: DollConfig
  displayName: string
  refresh: () => Promise<void>
  addItem: (data: Omit<Item, 'id' | 'user_id' | 'created_at' | 'image_path' | 'url'>, image: Blob) => Promise<void>
  updateItem: (id: string, patch: Partial<Item>) => Promise<void>
  deleteItem: (item: Item) => Promise<void>
  saveOutfit: (look: Look, name: string, occasion?: string) => Promise<void>
  deleteOutfit: (id: string) => Promise<void>
  saveDoll: (doll: DollConfig, displayName: string) => Promise<void>
  signOut: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [dataLoading, setDataLoading] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [doll, setDoll] = useState<DollConfig>(DEFAULT_DOLL)
  const [displayName, setDisplayName] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id

  const refresh = useCallback(async () => {
    if (!userId) return
    setDataLoading(true)
    try {
      const [itemsRes, outfitsRes, profileRes] = await Promise.all([
        supabase.from('items').select('*').order('created_at', { ascending: false }),
        supabase.from('outfits').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      ])
      const rows = (itemsRes.data ?? []) as Item[]
      if (rows.length) {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrls(rows.map((r) => r.image_path), 60 * 60 * 12)
        const byPath = new Map(signed?.map((s) => [s.path, s.signedUrl]) ?? [])
        rows.forEach((r) => (r.url = byPath.get(r.image_path) ?? undefined))
      }
      setItems(rows)
      setOutfits((outfitsRes.data ?? []) as Outfit[])
      if (profileRes.data) {
        setDoll({ ...DEFAULT_DOLL, ...(profileRes.data.doll as Partial<DollConfig>) })
        setDisplayName(profileRes.data.display_name ?? '')
      }
    } finally {
      setDataLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (userId) refresh()
    else {
      setItems([])
      setOutfits([])
      setDoll(DEFAULT_DOLL)
    }
  }, [userId, refresh])

  const addItem: Store['addItem'] = async (data, image) => {
    if (!userId) return
    const ext = image.type === 'image/webp' ? 'webp' : image.type === 'image/jpeg' ? 'jpg' : 'png'
    const path = `${userId}/${crypto.randomUUID()}.${ext}`
    const up = await supabase.storage.from(BUCKET).upload(path, image, { contentType: image.type })
    if (up.error) throw up.error
    const { data: row, error } = await supabase
      .from('items')
      .insert({ ...data, image_path: path })
      .select()
      .single()
    if (error) {
      await supabase.storage.from(BUCKET).remove([path])
      throw error
    }
    const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 12)
    setItems((prev) => [{ ...(row as Item), url: signed?.signedUrl }, ...prev])
  }

  const updateItem: Store['updateItem'] = async (id, patch) => {
    const { url: _url, ...clean } = patch
    void _url
    const { error } = await supabase.from('items').update(clean).eq('id', id)
    if (error) throw error
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...clean } : i)))
  }

  const deleteItem: Store['deleteItem'] = async (item) => {
    const { error } = await supabase.from('items').delete().eq('id', item.id)
    if (error) throw error
    await supabase.storage.from(BUCKET).remove([item.image_path])
    setItems((prev) => prev.filter((i) => i.id !== item.id))
  }

  const saveOutfit: Store['saveOutfit'] = async (look, name, occasion) => {
    const { data, error } = await supabase
      .from('outfits')
      .insert({
        name,
        occasion: occasion ?? null,
        top_id: look.dress ? null : look.top?.id ?? null,
        bottom_id: look.dress ? null : look.bottom?.id ?? null,
        dress_id: look.dress?.id ?? null,
        shoes_id: look.shoes?.id ?? null,
        outer_id: look.outer?.id ?? null,
      })
      .select()
      .single()
    if (error) throw error
    setOutfits((prev) => [data as Outfit, ...prev])
  }

  const deleteOutfit: Store['deleteOutfit'] = async (id) => {
    const { error } = await supabase.from('outfits').delete().eq('id', id)
    if (error) throw error
    setOutfits((prev) => prev.filter((o) => o.id !== id))
  }

  const saveDoll: Store['saveDoll'] = async (newDoll, name) => {
    if (!userId) return
    const { error } = await supabase
      .from('profiles')
      .upsert({ user_id: userId, doll: newDoll, display_name: name, updated_at: new Date().toISOString() })
    if (error) throw error
    setDoll(newDoll)
    setDisplayName(name)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const value = useMemo<Store>(
    () => ({
      session,
      loading: !authReady || dataLoading,
      items,
      outfits,
      doll,
      displayName,
      refresh,
      addItem,
      updateItem,
      deleteItem,
      saveOutfit,
      deleteOutfit,
      saveDoll,
      signOut,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, authReady, dataLoading, items, outfits, doll, displayName, refresh],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Convierte un outfit guardado en las prendas reales */
export function outfitToLook(o: Outfit, items: Item[]): Look {
  const find = (id: string | null) => (id ? items.find((i) => i.id === id) : undefined)
  return {
    top: find(o.top_id),
    bottom: find(o.bottom_id),
    dress: find(o.dress_id),
    shoes: find(o.shoes_id),
    outer: find(o.outer_id),
  }
}
