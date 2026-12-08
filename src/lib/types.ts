export type Category = 'top' | 'bottom' | 'dress' | 'shoes' | 'outer' | 'accessory'

export interface Item {
  id: string
  user_id: string
  category: Category
  name: string | null
  colors: string[]
  seasons: string[]
  styles: string[]
  tags: string[]
  pattern: string
  image_path: string
  favorite: boolean
  created_at: string
  /** URL firmada para mostrar la foto (se completa del lado del cliente) */
  url?: string
}

export interface Outfit {
  id: string
  name: string | null
  occasion: string | null
  top_id: string | null
  bottom_id: string | null
  dress_id: string | null
  shoes_id: string | null
  outer_id: string | null
  created_at: string
}

/** Un outfit armado en memoria con las prendas reales */
export interface Look {
  top?: Item
  bottom?: Item
  dress?: Item
  shoes?: Item
  outer?: Item
}

export const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'top', label: 'Arriba', emoji: '👚' },
  { id: 'bottom', label: 'Abajo', emoji: '👖' },
  { id: 'dress', label: 'Vestidos', emoji: '👗' },
  { id: 'shoes', label: 'Zapatos', emoji: '👟' },
  { id: 'outer', label: 'Abrigos', emoji: '🧥' },
  { id: 'accessory', label: 'Accesorios', emoji: '👜' },
]

export const COLORS: { id: string; hex: string; neutral?: boolean }[] = [
  { id: 'negro', hex: '#222222', neutral: true },
  { id: 'blanco', hex: '#f7f7f2', neutral: true },
  { id: 'gris', hex: '#9a9a9a', neutral: true },
  { id: 'beige', hex: '#e3cfa8', neutral: true },
  { id: 'marrón', hex: '#7a4e2d', neutral: true },
  { id: 'jean', hex: '#4a6fa5', neutral: true },
  { id: 'azul', hex: '#1f3f9a' },
  { id: 'celeste', hex: '#8ccbf0' },
  { id: 'verde', hex: '#3f9a52' },
  { id: 'oliva', hex: '#7a7a3a' },
  { id: 'amarillo', hex: '#f5d94a' },
  { id: 'naranja', hex: '#f08a3c' },
  { id: 'rojo', hex: '#d12f3a' },
  { id: 'bordó', hex: '#7a1f33' },
  { id: 'rosa', hex: '#f7a8c4' },
  { id: 'fucsia', hex: '#e0309a' },
  { id: 'lila', hex: '#b79be6' },
  { id: 'violeta', hex: '#6b3fa0' },
  { id: 'dorado', hex: '#d4af37' },
  { id: 'plateado', hex: '#c8ccd2' },
]

export const SEASONS = ['verano', 'media estación', 'invierno']
export const STYLES = ['casual', 'elegante', 'fiesta', 'oficina', 'deportivo', 'playa', 'cómodo']
export const PATTERNS = ['liso', 'rayas', 'cuadros', 'flores', 'lunares', 'animal print', 'estampado']

export function colorHex(id: string) {
  return COLORS.find((c) => c.id === id)?.hex ?? '#ccc'
}

export function currentSeason(date = new Date()): string {
  // Hemisferio sur
  const m = date.getMonth()
  if (m === 11 || m <= 1) return 'verano'
  if (m >= 5 && m <= 7) return 'invierno'
  return 'media estación'
}
