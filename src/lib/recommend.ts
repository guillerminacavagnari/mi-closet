import { COLORS, SEASONS, STYLES, type Item, type Look } from './types'

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/** Palabras de ocasiones → estilos que buscamos */
const OCCASIONS: { words: string[]; styles: string[]; season?: string }[] = [
  { words: ['cumple', 'cumpleanos', 'fiesta', 'boliche', 'noche', 'salir', 'previa', 'joda'], styles: ['fiesta', 'elegante'] },
  { words: ['elegante', 'casamiento', 'boda', 'evento', 'gala', 'formal', 'graduacion', 'egreso'], styles: ['elegante'] },
  { words: ['oficina', 'trabajo', 'reunion', 'entrevista', 'laburo'], styles: ['oficina', 'elegante'] },
  { words: ['cita', 'date', 'cena'], styles: ['elegante', 'casual'] },
  { words: ['casual', 'dia', 'facu', 'facultad', 'paseo', 'shopping', 'cafe', 'almuerzo', 'brunch'], styles: ['casual'] },
  { words: ['gym', 'gimnasio', 'deporte', 'correr', 'yoga', 'pilates'], styles: ['deportivo'] },
  { words: ['playa', 'pileta', 'vacaciones', 'mar'], styles: ['playa', 'casual'], season: 'verano' },
  { words: ['casa', 'comodo', 'comoda', 'relax', 'viaje', 'avion'], styles: ['cómodo', 'casual'] },
  { words: ['frio', 'invierno', 'nieve'], styles: [], season: 'invierno' },
  { words: ['calor', 'verano'], styles: [], season: 'verano' },
  { words: ['otono', 'primavera', 'templado'], styles: [], season: 'media estación' },
]

export interface Query {
  styles: string[]
  season?: string
  colors: string[]
  words: string[]
}

export function parseQuery(text: string): Query {
  const t = normalize(text)
  const words = t.split(/[^a-z0-9ñ]+/).filter(Boolean)
  const styles = new Set<string>()
  let season: string | undefined
  for (const occ of OCCASIONS) {
    if (occ.words.some((w) => words.some((x) => x.startsWith(w)))) {
      occ.styles.forEach((s) => styles.add(s))
      if (occ.season) season = occ.season
    }
  }
  for (const s of STYLES) if (t.includes(normalize(s))) styles.add(s)
  for (const s of SEASONS) if (t.includes(normalize(s))) season = s
  const colors = COLORS.filter((c) => words.includes(normalize(c.id))).map((c) => c.id)
  return { styles: [...styles], season, colors, words }
}

const NEUTRALS = new Set(COLORS.filter((c) => c.neutral).map((c) => c.id))
NEUTRALS.add('dorado')
NEUTRALS.add('plateado')

/** Pares de colores que quedan lindos juntos */
const GOOD_PAIRS: [string, string][] = [
  ['rosa', 'lila'], ['rosa', 'celeste'], ['celeste', 'amarillo'], ['azul', 'naranja'],
  ['verde', 'rosa'], ['bordó', 'rosa'], ['oliva', 'bordó'], ['violeta', 'amarillo'],
  ['fucsia', 'naranja'], ['rojo', 'rosa'], ['lila', 'amarillo'], ['celeste', 'blanco'],
  ['verde', 'celeste'], ['oliva', 'naranja'],
]
const BAD_PAIRS: [string, string][] = [['rojo', 'naranja'], ['verde', 'rojo'], ['fucsia', 'rojo'], ['violeta', 'verde']]

const hasPair = (list: [string, string][], a: string, b: string) =>
  list.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

export interface ScoredLook {
  look: Look
  score: number
  reasons: string[]
}

function lookItems(l: Look) {
  return [l.dress, l.top, l.bottom, l.shoes, l.outer].filter(Boolean) as Item[]
}

export function scoreLook(look: Look, q: Query): ScoredLook {
  const items = lookItems(look)
  const reasons: string[] = []
  let score = 0

  // estilo
  if (q.styles.length) {
    const main = items.filter((i) => i.category !== 'shoes')
    const matches = main.filter((i) => i.styles.some((s) => q.styles.includes(s))).length
    score += matches * 4
    score -= (main.length - matches) * 3 // prendas que no son del estilo pedido
    const shoesOk = look.shoes?.styles.some((s) => q.styles.includes(s))
    if (shoesOk) score += 2
    if (matches === main.length && main.length) reasons.push(`todo ${q.styles[0]}`)
    // penaliza mezclar deportivo con elegante
    const all = new Set(items.flatMap((i) => i.styles))
    if (all.has('deportivo') && (q.styles.includes('elegante') || q.styles.includes('fiesta'))) score -= 6
  }

  // temporada
  if (q.season) {
    const ok = items.filter((i) => !i.seasons.length || i.seasons.includes(q.season!)).length
    score += ok * 1.5
    const wrong = items.length - ok
    score -= wrong * 3
    if (!wrong) reasons.push(`ideal para ${q.season}`)
  }

  // colores pedidos
  if (q.colors.length) {
    if (items.some((i) => i.colors.some((c) => q.colors.includes(c)))) {
      score += 4
      reasons.push(`con ${q.colors.join(' y ')}`)
    }
  }

  // armonía de colores
  const accents = new Set(items.flatMap((i) => i.colors).filter((c) => !NEUTRALS.has(c)))
  const acc = [...accents]
  if (acc.length === 0) {
    score += 1.5
    reasons.push('neutros que siempre combinan')
  } else if (acc.length === 1) {
    score += 2.5
    reasons.push(`un toque de ${acc[0]}`)
  } else if (acc.length === 2) {
    if (hasPair(GOOD_PAIRS, acc[0], acc[1])) {
      score += 3
      reasons.push(`${acc[0]} + ${acc[1]} 💕`)
    } else if (hasPair(BAD_PAIRS, acc[0], acc[1])) score -= 4
  } else score -= (acc.length - 2) * 2.5

  // estampados: mejor uno solo
  const patterned = items.filter((i) => i.pattern && i.pattern !== 'liso').length
  if (patterned > 1) score -= (patterned - 1) * 3
  else if (patterned === 1) reasons.push('un estampado protagonista')

  score += items.filter((i) => i.favorite).length * 0.8
  if (!look.shoes) score -= 1

  return { look, score, reasons: reasons.slice(0, 3) }
}

function shuffle<T>(arr: T[]) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Arma muchas combinaciones posibles y devuelve las mejores, variadas */
export function recommend(items: Item[], q: Query, count = 12): ScoredLook[] {
  const by = (c: Item['category']) => items.filter((i) => i.category === c)
  const tops = shuffle(by('top')).slice(0, 25)
  const bottoms = shuffle(by('bottom')).slice(0, 25)
  const dresses = by('dress')
  const shoes: (Item | undefined)[] = by('shoes').length ? shuffle(by('shoes')).slice(0, 10) : [undefined]
  const outers = by('outer')
  const wantsOuter = q.season === 'invierno'

  const candidates: Look[] = []
  for (const s of shoes) {
    for (const t of tops) for (const b of bottoms) candidates.push({ top: t, bottom: b, shoes: s })
    for (const d of dresses) candidates.push({ dress: d, shoes: s })
  }
  if (wantsOuter && outers.length) {
    candidates.forEach((c) => (c.outer = outers[Math.floor(Math.random() * outers.length)]))
  }

  const scored = candidates
    .map((l) => scoreLook(l, q))
    .map((s) => ({ ...s, score: s.score + Math.random() * 1.2 }))
    .sort((a, b) => b.score - a.score)

  // diversidad: no repetir demasiado la misma prenda principal
  const used = new Map<string, number>()
  const out: ScoredLook[] = []
  for (const s of scored) {
    const keys = lookItems(s.look).filter((i) => i.category !== 'shoes').map((i) => i.id)
    if (keys.some((k) => (used.get(k) ?? 0) >= 2)) continue
    keys.forEach((k) => used.set(k, (used.get(k) ?? 0) + 1))
    out.push(s)
    if (out.length >= count) break
  }
  return out
}
