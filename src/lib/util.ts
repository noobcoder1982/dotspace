export const uid = () => Math.random().toString(36).slice(2, 10)
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const pad = (n: number) => String(n).padStart(2, '0')
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function daysFromNow(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return isoDate(d)
}

export function relTime(ts: number) {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  return `${d}d ago`
}

export function isTypingTarget(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false
  return t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'
}
