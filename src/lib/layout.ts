import type { Widget } from '../types'
import { HEADER_H } from '../store'

export function packWidgetsToGrid(widgets: Widget[], maxWidth = 960, gap = 24, grid = 8): Widget[] {
  if (!widgets.length) return widgets
  const snap = (v: number) => Math.round(v / grid) * grid
  const effH = (w: Widget) => (w.collapsed ? HEADER_H : w.h)

  // Preserve visual reading order (top-to-bottom row bands, then left-to-right)
  const ordered = [...widgets].sort((a, b) => {
    const rowA = Math.round(a.y / 96)
    const rowB = Math.round(b.y / 96)
    return rowA !== rowB ? rowA - rowB : a.x - b.x
  })

  const placed: Array<{ x: number; y: number; w: number; h: number }> = []
  const result = new Map<string, { x: number; y: number }>()

  const overlaps = (ax: number, ay: number, aw: number, ah: number) =>
    placed.some((p) => ax < p.x + p.w + gap / 2 && ax + aw + gap / 2 > p.x && ay < p.y + p.h + gap / 2 && ay + ah + gap / 2 > p.y)

  for (const w of ordered) {
    const wh = effH(w)
    const xSet = new Set<number>([0])
    const ySet = new Set<number>([0])
    for (const p of placed) {
      xSet.add(snap(p.x + p.w + gap))
      ySet.add(snap(p.y))
      ySet.add(snap(p.y + p.h + gap))
    }

    const xs = [...xSet].sort((a, b) => a - b)
    const ys = [...ySet].sort((a, b) => a - b)

    let best: { x: number; y: number } | null = null
    for (const cy of ys) {
      for (const cx of xs) {
        if (cx > 0 && cx + w.w > maxWidth) continue
        if (!overlaps(cx, cy, w.w, wh)) {
          best = { x: cx, y: cy }
          break
        }
      }
      if (best) break
    }

    const pos = best ?? { x: 0, y: ys[ys.length - 1] ?? 0 }
    placed.push({ x: pos.x, y: pos.y, w: w.w, h: wh })
    result.set(w.id, pos)
  }

  return widgets.map((w) => {
    const p = result.get(w.id)
    return p ? { ...w, x: p.x, y: p.y } : w
  })
}
