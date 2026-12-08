export type HairStyle = 'largo' | 'ondas' | 'carre' | 'rodete' | 'colitas'
export type Glasses = 'ninguno' | 'redondos' | 'gatito' | 'corazon'

export interface DollConfig {
  skin: string
  eyes: string
  hairColor: string
  hairStyle: HairStyle
  glasses: Glasses
  glassesColor: string
  lips: string
  eyeshadow: string
  freckles: boolean
}

export const DEFAULT_DOLL: DollConfig = {
  skin: '#f6cfb0',
  eyes: '#6b4226',
  hairColor: '#5a3a24',
  hairStyle: 'ondas',
  glasses: 'ninguno',
  glassesColor: '#e0309a',
  lips: '#e87a96',
  eyeshadow: '#f6b8d6',
  freckles: false,
}

export const DOLL_OPTIONS = {
  skin: ['#fde7d6', '#f6cfb0', '#e8b48e', '#c98e66', '#a0684a', '#6e4530'],
  eyes: ['#6b4226', '#2e2019', '#4f8fd6', '#4e9a6a', '#9a8048', '#8a6cd1'],
  hairColor: ['#2a1d17', '#5a3a24', '#a66b3a', '#e7c27a', '#c4502e', '#f2a7c8', '#b7a6f0', '#8fd0ec'],
  lips: ['#e87a96', '#d14b6b', '#c98370', '#a8344e', '#f4a6ae', '#b3609a'],
  eyeshadow: ['#f6b8d6', '#c9b6f2', '#a8dcf0', '#f6d98c', '#b8e6c4', 'none'],
  glassesColor: ['#e0309a', '#222222', '#b79be6', '#4a6fa5', '#d4af37', '#f08a3c'],
  hairStyle: [
    { id: 'largo', label: 'Lacio largo' },
    { id: 'ondas', label: 'Ondas' },
    { id: 'carre', label: 'Carré' },
    { id: 'rodete', label: 'Rodete' },
    { id: 'colitas', label: 'Colitas' },
  ] as { id: HairStyle; label: string }[],
  glasses: [
    { id: 'ninguno', label: 'Sin anteojos' },
    { id: 'redondos', label: 'Redondos' },
    { id: 'gatito', label: 'Cat-eye' },
    { id: 'corazon', label: 'Corazón' },
  ] as { id: Glasses; label: string }[],
}

/** Mezcla un color hex con negro (amt<0) o blanco (amt>0) */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const target = amt < 0 ? 0 : 255
  const a = Math.abs(amt)
  const ch = (v: number) => Math.round(v + (target - v) * a)
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}
