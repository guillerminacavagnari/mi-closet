import { useId } from 'react'
import { shade, type DollConfig } from '../lib/doll'
import type { Item, Look } from '../lib/types'

/** Zonas del cuerpo donde se "pegan" las fotos de las prendas (coordenadas del SVG 200x400) */
const ZONES = {
  top: { x: 52, y: 148, w: 96, h: 100, align: 'xMidYMin meet' },
  outer: { x: 50, y: 146, w: 100, h: 136, align: 'xMidYMin meet' },
  bottom: { x: 68, y: 224, w: 64, h: 148, align: 'xMidYMin meet' },
  dress: { x: 58, y: 150, w: 84, h: 200, align: 'xMidYMin meet' },
  shoes: { x: 70, y: 352, w: 60, h: 42, align: 'xMidYMax meet' },
} as const

function tilt(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return ((Math.abs(h) % 9) - 4) * 0.8
}

const mirror = 'matrix(-1 0 0 1 200 0)'

function HairBack({ c }: { c: DollConfig }) {
  const fill = c.hairColor
  switch (c.hairStyle) {
    case 'largo':
      return <path fill={fill} d="M46,90 Q40,24 100,22 Q160,24 154,90 Q160,170 162,238 Q132,248 100,242 Q68,248 38,238 Q40,170 46,90 Z" />
    case 'ondas':
      return <path fill={fill} d="M46,90 Q38,24 100,22 Q162,24 154,90 Q172,128 156,160 Q174,196 158,232 Q130,252 100,242 Q70,252 42,232 Q26,196 44,160 Q28,128 46,90 Z" />
    case 'carre':
      return <path fill={fill} d="M46,92 Q40,24 100,22 Q160,24 154,92 Q156,128 162,152 Q130,162 100,158 Q70,162 38,152 Q44,128 46,92 Z" />
    case 'rodete':
      return (
        <g fill={fill}>
          <circle cx="100" cy="22" r="22" />
          <path d="M50,92 Q46,32 100,30 Q154,32 150,92 Z" />
        </g>
      )
    case 'colitas':
      return (
        <g fill={fill}>
          <path d="M50,92 Q46,28 100,26 Q154,28 150,92 Z" />
          <path d="M54,62 Q16,80 20,150 Q24,196 40,212 Q44,170 46,134 Q48,96 62,74 Z" />
          <path transform={mirror} d="M54,62 Q16,80 20,150 Q24,196 40,212 Q44,170 46,134 Q48,96 62,74 Z" />
        </g>
      )
  }
}

function HairFront({ c }: { c: DollConfig }) {
  const fill = c.hairColor
  const hi = shade(c.hairColor, 0.35)
  const long = c.hairStyle === 'largo' || c.hairStyle === 'ondas'
  return (
    <g>
      {long && (
        <g fill={fill}>
          <path d="M56,78 Q44,120 50,170 Q57,178 65,172 Q58,140 62,110 Q62,90 60,78 Z" />
          <path transform={mirror} d="M56,78 Q44,120 50,170 Q57,178 65,172 Q58,140 62,110 Q62,90 60,78 Z" />
        </g>
      )}
      <path fill={fill} d="M50,96 Q44,28 100,26 Q156,28 150,96 Q148,64 128,50 Q116,70 84,66 Q62,70 54,100 Z" />
      <path fill="none" stroke={hi} strokeWidth="3" strokeLinecap="round" opacity="0.45" d="M72,40 Q96,30 120,36" />
      {c.hairStyle === 'colitas' && (
        <g fill="#ff6fb5">
          <circle cx="52" cy="70" r="5" />
          <circle cx="148" cy="70" r="5" />
        </g>
      )}
      {c.hairStyle === 'rodete' && <path d="M84,8 Q100,0 116,8" stroke="#ff6fb5" strokeWidth="4" fill="none" strokeLinecap="round" />}
    </g>
  )
}

function Eye({ c, clipId }: { c: DollConfig; clipId: string }) {
  const eyeShape = 'M62,99 Q77,82 95,95 Q82,110 62,99 Z'
  return (
    <g transform="translate(75 97) scale(1.15) translate(-79 -97)">
      {c.eyeshadow !== 'none' && (
        <path fill={c.eyeshadow} opacity="0.8" d="M57,99 Q72,72 99,92 L97,96 Q78,82 62,100 Z" />
      )}
      <clipPath id={clipId}>
        <path d={eyeShape} />
      </clipPath>
      <path fill="#fff" d={eyeShape} />
      <g clipPath={`url(#${clipId})`}>
        <circle cx="79" cy="96" r="9.5" fill={c.eyes} />
        <circle cx="79" cy="96" r="9.5" fill="none" stroke={shade(c.eyes, -0.4)} strokeWidth="1.2" />
        <circle cx="79" cy="96" r="4.5" fill="#1b1414" />
        <circle cx="82.5" cy="92.5" r="2.6" fill="#fff" />
        <circle cx="75.5" cy="99.5" r="1.2" fill="#fff" />
      </g>
      <path d="M59,101 Q76,79 97,94" fill="none" stroke="#2a1d17" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M61,100 L52,94 M63,96 L56,88 M67,92 L62,84" stroke="#2a1d17" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M65,102 Q80,110 94,98" fill="none" stroke="#2a1d17" strokeWidth="0.8" opacity="0.5" />
      <path d="M60,80 Q76,66 95,75" fill="none" stroke={shade(c.hairColor, -0.25)} strokeWidth="2.6" strokeLinecap="round" />
    </g>
  )
}

function GlassesLayer({ c }: { c: DollConfig }) {
  const s = c.glassesColor
  if (c.glasses === 'ninguno') return null
  if (c.glasses === 'redondos')
    return (
      <g fill={s} fillOpacity="0.12" stroke={s} strokeWidth="2.4">
        <circle cx="75" cy="97" r="18" />
        <circle cx="125" cy="97" r="18" />
        <path fill="none" d="M93,95 Q100,90 107,95 M57,94 L50,90 M143,94 L150,90" />
      </g>
    )
  if (c.glasses === 'gatito') {
    const lens = 'M50,80 L62,86 L92,87 Q98,98 90,110 Q75,117 62,109 Q52,100 50,80 Z'
    return (
      <g fill={s} fillOpacity="0.15" stroke={s} strokeWidth="2.6" strokeLinejoin="round">
        <path d={lens} />
        <path transform={mirror} d={lens} />
        <path fill="none" d="M92,93 Q100,89 108,93" />
      </g>
    )
  }
  const heart = 'M0,10 C-14,1 -17,-11 -9,-15 C-4,-17 0,-13 0,-10 C0,-13 4,-17 9,-15 C17,-11 14,1 0,10 Z'
  return (
    <g fill={s} fillOpacity="0.2" stroke={s} strokeWidth="1.6">
      <path transform="translate(75 99) scale(1.4)" d={heart} />
      <path transform="translate(125 99) scale(1.4)" d={heart} />
      <path fill="none" d="M94,92 Q100,88 106,92" />
    </g>
  )
}

function Clothing({ item, zone, filterId }: { item?: Item; zone: keyof typeof ZONES; filterId: string }) {
  if (!item?.url) return null
  const z = ZONES[zone]
  return (
    <g transform={`rotate(${tilt(item.id)} ${z.x + z.w / 2} ${z.y + z.h / 2})`}>
      <image
        href={item.url}
        x={z.x}
        y={z.y}
        width={z.w}
        height={z.h}
        preserveAspectRatio={z.align}
        filter={`url(#${filterId})`}
      />
    </g>
  )
}

interface Props {
  config: DollConfig
  look?: Look
  className?: string
}

export default function Doll({ config: c, look = {}, className }: Props) {
  const uid = useId().replace(/:/g, '')
  const stickerId = `st${uid}`
  const skinLine = shade(c.skin, -0.25)
  const hasDress = !!look.dress?.url
  const hasTop = !!look.top?.url
  const hasBottom = !!look.bottom?.url
  const hasShoes = !!look.shoes?.url

  return (
    <svg viewBox="0 0 200 400" className={className} role="img" aria-label="Tu muñeca">
      <defs>
        <filter id={stickerId} x="-15%" y="-15%" width="130%" height="130%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="grow" />
          <feFlood floodColor="#ffffff" />
          <feComposite in2="grow" operator="in" result="outline" />
          <feDropShadow in="outline" dx="1.5" dy="2.5" stdDeviation="1.5" floodColor="#5a3a6a" floodOpacity="0.35" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="100" cy="390" rx="40" ry="6" fill="#5a3a6a" opacity="0.15" />

      <HairBack c={c} />

      {/* cuerpo */}
      <g fill={c.skin} stroke={skinLine} strokeWidth="0.8">
        <path d="M92,138 L108,138 L108,164 L92,164 Z" />
        <path d="M76,164 Q64,168 62,190 L58,252 Q58,262 64,262 Q68,260 68,252 L72,196 Q74,180 82,172 Z" />
        <path transform={mirror} d="M76,164 Q64,168 62,190 L58,252 Q58,262 64,262 Q68,260 68,252 L72,196 Q74,180 82,172 Z" />
        <path d="M74,162 Q100,154 126,162 Q130,178 124,196 Q118,214 120,236 L80,236 Q82,214 76,196 Q70,178 74,162 Z" />
        <path d="M80,234 L120,234 Q130,250 126,268 L74,268 Q70,250 80,234 Z" />
        <path d="M76,262 L99,262 Q98,300 96,330 L94,372 L86,372 L84,330 Q78,300 76,262 Z" />
        <path d="M101,262 L124,262 Q122,300 116,330 L114,372 L106,372 L104,330 Q102,300 101,262 Z" />
        <path d="M84,368 L96,368 Q98,380 92,385 L79,385 Q77,378 84,368 Z" />
        <path transform={mirror} d="M84,368 L96,368 Q98,380 92,385 L79,385 Q77,378 84,368 Z" />
      </g>

      {/* ropa básica cuando falta alguna prenda */}
      {!hasDress && !hasTop && (
        <path fill="#e3d4ff" stroke="#b79be6" strokeWidth="1" d="M80,164 Q100,176 120,164 Q126,180 122,198 Q118,216 120,238 L80,238 Q82,216 78,198 Q74,180 80,164 Z" />
      )}
      {!hasDress && !hasBottom && (
        <path fill="#ffd6e8" stroke="#ff9ccb" strokeWidth="1" d="M79,234 L121,234 Q128,250 126,278 L102,278 L100,264 L98,278 L74,278 Q72,250 79,234 Z" />
      )}
      {!hasShoes && (
        <g fill="#ff9ccb">
          <path d="M83,374 L97,374 Q98,382 92,386 L78,386 Q76,380 83,374 Z" />
          <path transform={mirror} d="M83,374 L97,374 Q98,382 92,386 L78,386 Q76,380 83,374 Z" />
        </g>
      )}

      {/* prendas reales: fotos recortadas como stickers */}
      {hasDress ? (
        <Clothing item={look.dress} zone="dress" filterId={stickerId} />
      ) : (
        <>
          <Clothing item={look.bottom} zone="bottom" filterId={stickerId} />
          <Clothing item={look.top} zone="top" filterId={stickerId} />
        </>
      )}
      <Clothing item={look.shoes} zone="shoes" filterId={stickerId} />
      <Clothing item={look.outer} zone="outer" filterId={stickerId} />

      {/* cabeza */}
      <path
        fill={c.skin}
        stroke={skinLine}
        strokeWidth="0.8"
        d="M54,88 Q54,40 100,38 Q146,40 146,88 Q146,126 122,142 Q100,154 78,142 Q54,126 54,88 Z"
      />
      <ellipse cx="66" cy="118" rx="10" ry="5.5" fill="#ff8fb1" opacity="0.3" />
      <ellipse cx="134" cy="118" rx="10" ry="5.5" fill="#ff8fb1" opacity="0.3" />
      {c.freckles && (
        <g fill={shade(c.skin, -0.35)} opacity="0.7">
          <circle cx="84" cy="114" r="1" /><circle cx="89" cy="117" r="0.9" /><circle cx="80" cy="118" r="0.8" />
          <circle cx="116" cy="114" r="1" /><circle cx="111" cy="117" r="0.9" /><circle cx="120" cy="118" r="0.8" />
        </g>
      )}
      <Eye c={c} clipId={`le${uid}`} />
      <g transform={mirror}>
        <Eye c={c} clipId={`re${uid}`} />
      </g>
      <path d="M98,113 Q102,120 105,117" fill="none" stroke={skinLine} strokeWidth="1.4" strokeLinecap="round" />
      <path fill={c.lips} d="M84,129 Q92,121 100,126 Q108,121 116,129 Q100,133 84,129 Z" />
      <path fill={shade(c.lips, 0.1)} d="M84,129 Q100,148 116,129 Q100,134 84,129 Z" />
      <path d="M84,129 Q100,134 116,129" fill="none" stroke={shade(c.lips, -0.35)} strokeWidth="1" />
      <ellipse cx="105" cy="136" rx="4" ry="1.6" fill="#fff" opacity="0.55" />

      <HairFront c={c} />
      <GlassesLayer c={c} />
    </svg>
  )
}
