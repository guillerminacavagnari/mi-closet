// Lee un link (tienda, Pinterest, Instagram…) y devuelve foto, título, tienda y precio
// usando las etiquetas Open Graph y los datos de producto (JSON-LD) de la página.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MAX_BYTES = 1_500_000
const UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}

/** Evita que se usen links a redes internas */
function isPublicUrl(u: URL) {
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
  const h = u.hostname.toLowerCase()
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return false
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split('.').map(Number)
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224)
      return false
  }
  if (h.startsWith('[') || h.includes(':')) return false // IPv6 literal
  return true
}

function decode(s: string) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .trim()
}

function meta(html: string, keys: string[]): string | undefined {
  for (const k of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']+)["']`, 'i')
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${k}["']`, 'i')
    const m = html.match(re1) ?? html.match(re2)
    if (m?.[1]) return decode(m[1])
  }
}

function findOffer(node: unknown): { price?: number; currency?: string; image?: string; name?: string } | undefined {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findOffer(n)
      if (r?.price) return r
    }
    return
  }
  const o = node as Record<string, unknown>
  if (o['@graph']) return findOffer(o['@graph'])
  const type = String(o['@type'] ?? '')
  if (type.includes('Product')) {
    const offers = Array.isArray(o.offers) ? o.offers[0] : o.offers
    const off = (offers ?? {}) as Record<string, unknown>
    const price = Number(off.price ?? off.lowPrice ?? (off.priceSpecification as Record<string, unknown>)?.price)
    const img = Array.isArray(o.image) ? o.image[0] : o.image
    return {
      price: Number.isFinite(price) && price > 0 ? price : undefined,
      currency: (off.priceCurrency as string) ?? undefined,
      image: typeof img === 'string' ? img : (img as Record<string, string>)?.url,
      name: o.name as string,
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Usá POST' }, 405)

  let target: URL
  try {
    const { url } = await req.json()
    target = new URL(String(url).trim())
  } catch {
    return json({ error: 'Link inválido' }, 400)
  }
  if (!isPublicUrl(target)) return json({ error: 'Link no permitido' }, 400)

  try {
    // seguimos redirecciones a mano para revisar cada destino (ej: pin.it → pinterest.com)
    let res: Response | undefined
    let current = target
    for (let i = 0; i < 5; i++) {
      res = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8' },
      })
      const loc = res.headers.get('location')
      if (res.status >= 300 && res.status < 400 && loc) {
        current = new URL(loc, current)
        if (!isPublicUrl(current)) return json({ error: 'Link no permitido' }, 400)
        continue
      }
      break
    }
    if (!res || !res.ok) return json({ error: `La página respondió ${res?.status}` }, 502)
    if (!(res.headers.get('content-type') ?? '').includes('html')) return json({ url: current.href, title: null })

    // leemos como máximo 1.5 MB
    const reader = res.body!.getReader()
    const chunks: Uint8Array[] = []
    let size = 0
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      size += value.length
    }
    reader.cancel().catch(() => {})
    const all = new Uint8Array(size)
    let off = 0
    for (const c of chunks) {
      all.set(c, off)
      off += c.length
    }
    const html = new TextDecoder().decode(all)

    let product: ReturnType<typeof findOffer>
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        product = findOffer(JSON.parse(m[1].trim()))
        if (product?.price) break
      } catch { /* JSON roto, seguimos */ }
    }

    const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]
    let image = product?.image ?? meta(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'])
    if (image) image = new URL(image, current).href
    const priceStr = meta(html, ['product:price:amount', 'og:price:amount', 'price'])
    const price = product?.price ?? (priceStr ? Number(priceStr.replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) : undefined)

    return json({
      url: current.href,
      title: product?.name ?? meta(html, ['og:title', 'twitter:title']) ?? (titleTag ? decode(titleTag) : null),
      image: image ?? null,
      store: meta(html, ['og:site_name']) ?? current.hostname.replace(/^www\./, ''),
      price: price && Number.isFinite(price) ? price : null,
      currency: product?.currency ?? meta(html, ['product:price:currency', 'og:price:currency']) ?? null,
    })
  } catch (e) {
    return json({ error: 'No pude leer el link: ' + (e as Error).message }, 502)
  }
})
