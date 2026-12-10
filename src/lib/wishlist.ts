import { supabase, BUCKET } from './supabase'
import { prepareImage } from './images'

export interface WishItem {
  id: string
  title: string | null
  url: string | null
  image_url: string | null
  image_path: string | null
  price: number | null
  currency: string
  store: string | null
  category: string | null
  notes: string | null
  priority: number
  bought: boolean
  created_at: string
  /** foto para mostrar: la subida (URL firmada) o la del link */
  display?: string
}

export type WishInput = Omit<WishItem, 'id' | 'created_at' | 'display'>

export interface LinkPreview {
  url?: string
  title?: string | null
  image?: string | null
  store?: string | null
  price?: number | null
  currency?: string | null
  error?: string
}

export async function loadWishlist(): Promise<WishItem[]> {
  const { data, error } = await supabase.from('wishlist').select('*').order('created_at', { ascending: false })
  if (error) throw error
  const rows = (data ?? []) as WishItem[]
  const paths = rows.map((r) => r.image_path).filter(Boolean) as string[]
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 12)
    const byPath = new Map(signed?.map((s) => [s.path, s.signedUrl]) ?? [])
    rows.forEach((r) => r.image_path && (r.display = byPath.get(r.image_path) ?? undefined))
  }
  rows.forEach((r) => (r.display ??= r.image_url ?? undefined))
  return rows
}

export async function uploadWishPhoto(file: Blob): Promise<string> {
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('No hay sesión')
  const img = await prepareImage(file)
  const ext = img.type === 'image/webp' ? 'webp' : 'png'
  const path = `${u.user.id}/wish/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, img, { contentType: img.type })
  if (error) throw error
  return path
}

export async function saveWish(input: WishInput, id?: string): Promise<void> {
  const q = id ? supabase.from('wishlist').update(input).eq('id', id) : supabase.from('wishlist').insert(input)
  const { error } = await q
  if (error) throw error
}

export async function deleteWish(w: WishItem): Promise<void> {
  const { error } = await supabase.from('wishlist').delete().eq('id', w.id)
  if (error) throw error
  if (w.image_path) await supabase.storage.from(BUCKET).remove([w.image_path])
}

export async function fetchPreview(url: string): Promise<LinkPreview> {
  const { data, error } = await supabase.functions.invoke('link-preview', { body: { url } })
  if (error) {
    // el cuerpo del error trae el mensaje de la función
    try {
      const body = await (error as { context?: Response }).context?.json()
      return { error: body?.error ?? error.message }
    } catch {
      return { error: error.message }
    }
  }
  return data as LinkPreview
}

/** Saca el primer link de un texto (Pinterest comparte "Mirá este Pin… https://pin.it/xyz") */
export function extractUrl(text: string): string | null {
  return text.match(/https?:\/\/[^\s"'<>]+/i)?.[0] ?? null
}

export function formatPrice(price: number | null, currency: string) {
  if (price == null) return null
  const n = new Intl.NumberFormat('es-AR', { maximumFractionDigits: price % 1 ? 2 : 0 }).format(price)
  return currency === 'USD' ? `US$ ${n}` : currency === 'EUR' ? `€ ${n}` : `$ ${n}`
}

/** Clave donde guardamos lo que llega con "Compartir" desde otra app */
export const SHARED_KEY = 'mi-closet-shared'
