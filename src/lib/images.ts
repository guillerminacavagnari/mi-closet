import { COLORS } from './types'

const MAX_SIDE = 900

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** Quita el fondo de la foto en el propio celular (la primera vez descarga el modelo). */
export async function removeBackground(file: Blob, onProgress?: (pct: number) => void): Promise<Blob> {
  const { removeBackground } = await import('@imgly/background-removal')
  return removeBackground(file, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      if (key.startsWith('fetch') && total) onProgress?.(Math.round((current / total) * 100))
    },
  })
}

/** Achica la imagen y recorta los bordes transparentes. */
export async function prepareImage(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob)
  try {
    const img = await loadImage(url)
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
    const w = Math.round(img.width * scale)
    const h = Math.round(img.height * scale)
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)

    // recorte de transparencia
    const data = ctx.getImageData(0, 0, w, h).data
    let minX = w, minY = h, maxX = -1, maxY = -1
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 12) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    let out = c
    if (maxX > minX && maxY > minY && (maxX - minX < w - 4 || maxY - minY < h - 4)) {
      const cw = maxX - minX + 1
      const ch = maxY - minY + 1
      out = document.createElement('canvas')
      out.width = cw
      out.height = ch
      out.getContext('2d')!.drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch)
    }
    return await new Promise<Blob>((resolve, reject) =>
      out.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), 'image/webp', 0.86),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const PALETTE = COLORS.filter((c) => c.id !== 'dorado' && c.id !== 'plateado').map((c) => ({
  id: c.id,
  rgb: hexToRgb(c.hex),
}))

/** Mira los píxeles de la prenda y adivina colores y si parece estampada. */
export async function analyzeColors(blob: Blob): Promise<{ colors: string[]; looksPatterned: boolean }> {
  const url = URL.createObjectURL(blob)
  try {
    const img = await loadImage(url)
    const S = 64
    const c = document.createElement('canvas')
    c.width = S
    c.height = S
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, S, S)
    const d = ctx.getImageData(0, 0, S, S).data
    let hasAlpha = false
    for (let i = 3; i < d.length; i += 4) if (d[i] < 200) { hasAlpha = true; break }

    const counts = new Map<string, number>()
    let total = 0
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4
        if (hasAlpha) {
          if (d[i + 3] < 200) continue
        } else if (x < S * 0.2 || x > S * 0.8 || y < S * 0.2 || y > S * 0.8) {
          continue // sin transparencia: miramos solo el centro
        }
        const r = d[i], g = d[i + 1], b = d[i + 2]
        let best = PALETTE[0], bestD = Infinity
        for (const p of PALETTE) {
          // distancia "redmean", más parecida a cómo vemos los colores
          const rm = (r + p.rgb[0]) / 2
          const dr = r - p.rgb[0], dg = g - p.rgb[1], db = b - p.rgb[2]
          const dist = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db
          if (dist < bestD) { bestD = dist; best = p }
        }
        counts.set(best.id, (counts.get(best.id) ?? 0) + 1)
        total++
      }
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
    const colors = sorted.filter(([, n], i) => i === 0 || n / total > 0.18).slice(0, 2).map(([id]) => id)
    const significant = sorted.filter(([, n]) => n / total > 0.1).length
    return { colors, looksPatterned: significant >= 3 }
  } finally {
    URL.revokeObjectURL(url)
  }
}
