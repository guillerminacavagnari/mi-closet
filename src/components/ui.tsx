import { useEffect, type ReactNode } from 'react'
import { colorHex } from '../lib/types'

export function Chips({
  options,
  value,
  onChange,
  multi = true,
  render,
}: {
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
  multi?: boolean
  render?: (o: string) => ReactNode
}) {
  const toggle = (o: string) => {
    if (multi) onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
    else onChange(value.includes(o) ? [] : [o])
  }
  return (
    <div className="chips">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          className={'chip' + (value.includes(o) ? ' on' : '')}
          onClick={() => toggle(o)}
        >
          {render ? render(o) : o}
        </button>
      ))}
    </div>
  )
}

export function ColorDot({ id }: { id: string }) {
  return <span className="dot" style={{ background: colorHex(id) }} />
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet paper" onClick={(e) => e.stopPropagation()}>
        <div className="tape tape-top" />
        <button className="sheet-close" onClick={onClose} aria-label="Cerrar">✕</button>
        {title && <h2 className="hand">{title}</h2>}
        {children}
      </div>
    </div>
  )
}

export function Empty({ emoji, children }: { emoji: string; children: ReactNode }) {
  return (
    <div className="empty paper">
      <div className="empty-emoji">{emoji}</div>
      {children}
    </div>
  )
}
