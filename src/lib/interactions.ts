import { useStore, active, activeViewport, HEADER_H } from '../store'
import type { Guide, Widget } from '../types'
import { META } from '../widgets/meta'

type Rect = { x: number; y: number; w: number; h: number }

export const effH = (w: Widget) => (w.collapsed ? HEADER_H : w.h)
export const rectOf = (w: Widget): Rect => ({ x: w.x, y: w.y, w: w.w, h: effH(w) })

export function isPanGesture(e: { button: number }) {
  const s = useStore.getState()
  return e.button === 1 || s.tool === 'hand' || s.spaceHeld
}

const INTERACTIVE = 'button, input, textarea, select, a, [contenteditable="true"], [data-nodrag], [role="slider"], [role="checkbox"]'
export const isInteractive = (t: EventTarget | null) => t instanceof Element && !!t.closest(INTERACTIVE)

/** Grid snap first, then alignment to other widgets' edges/centres (which wins). */
export function snapRect(r: Rect, others: Rect[], zoom: number, bypass = false): { x: number; y: number; guides: Guide[] } {
  const { snap, grid, guides: showGuides } = useStore.getState().settings
  let x = r.x
  let y = r.y
  if (bypass) return { x, y, guides: [] }
  if (snap) {
    x = Math.round(x / grid) * grid
    y = Math.round(y / grid) * grid
  }
  const guides: Guide[] = []
  if (!showGuides) return { x, y, guides }
  const th = Math.min(8, 5 / zoom)

  const axis = (k: 'x' | 'y') => {
    const size = k === 'x' ? r.w : r.h
    const raw = k === 'x' ? r.x : r.y
    const offs = [0, size / 2, size]
    let best: { d: number; val: number; pos: number; o: Rect } | null = null
    for (const o of others) {
      const op = k === 'x' ? o.x : o.y
      const os = k === 'x' ? o.w : o.h
      for (const target of [op, op + os / 2, op + os]) {
        for (const off of offs) {
          const d = Math.abs(raw + off - target)
          if (d < th && (!best || d < best.d)) best = { d, val: target - off, pos: target, o }
        }
      }
    }
    if (!best) return
    if (k === 'x') x = best.val
    else y = best.val
    const self = k === 'x' ? { a: y, b: y + r.h } : { a: x, b: x + r.w }
    const other = k === 'x' ? { a: best.o.y, b: best.o.y + best.o.h } : { a: best.o.x, b: best.o.x + best.o.w }
    guides.push({ axis: k, pos: best.pos, from: Math.min(self.a, other.a), to: Math.max(self.b, other.b) })
  }
  axis('x')
  axis('y')
  return { x, y, guides }
}

function track(onMove: (e: PointerEvent) => void, onUp: (e: PointerEvent) => void) {
  const up = (e: PointerEvent) => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    onUp(e)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
}

export function startDrag(e: React.PointerEvent, id: string) {
  const s = useStore.getState()
  let selection = s.selection
  if (e.shiftKey) {
    if (selection.includes(id)) {
      s.select(selection.filter((x) => x !== id))
      return
    }
    selection = [...selection, id]
    s.select(selection)
  } else if (!selection.includes(id)) {
    selection = [id]
    s.select(selection)
  }

  const widgets = active(s).widgets
  const movers = widgets.filter((w) => selection.includes(w.id) && !w.locked)
  if (!movers.length) return
  const start = new Map(movers.map((w) => [w.id, { x: w.x, y: w.y }]))
  const x0 = Math.min(...movers.map((w) => w.x))
  const y0 = Math.min(...movers.map((w) => w.y))
  const bbox = {
    x: x0,
    y: y0,
    w: Math.max(...movers.map((w) => w.x + w.w)) - x0,
    h: Math.max(...movers.map((w) => w.y + effH(w))) - y0,
  }
  const others = widgets.filter((w) => !selection.includes(w.id)).map(rectOf)
  const zoom = activeViewport(s).zoom
  const sx = e.clientX
  const sy = e.clientY
  let moved = false

  track(
    (ev) => {
      if (!moved) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return
        moved = true
        s.checkpoint()
        s.setInteracting(true)
      }
      const snapped = snapRect(
        { ...bbox, x: bbox.x + (ev.clientX - sx) / zoom, y: bbox.y + (ev.clientY - sy) / zoom },
        others,
        zoom,
        ev.altKey,
      )
      const dx = snapped.x - bbox.x
      const dy = snapped.y - bbox.y
      s.setWidgets((ws) => ws.map((w) => {
        const st = start.get(w.id)
        return st ? { ...w, x: st.x + dx, y: st.y + dy } : w
      }))
      s.setGuides(snapped.guides)
    },
    () => {
      if (moved) {
        s.setInteracting(false)
        s.setGuides([])
        s.onLayoutMutated()
      }
    },
  )
}

export type Dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export function startResize(e: React.PointerEvent, id: string, dir: Dir) {
  e.stopPropagation()
  e.preventDefault()
  const s = useStore.getState()
  const w = active(s).widgets.find((x) => x.id === id)
  if (!w || w.locked) return
  const min = META[w.type].min
  const zoom = activeViewport(s).zoom
  const { snap, grid, guides: showGuides } = s.settings
  const others = active(s).widgets.filter((x2) => x2.id !== id).map(rectOf)
  const th = Math.min(8, 5 / zoom)
  const sx = e.clientX
  const sy = e.clientY
  const r0 = { x: w.x, y: w.y, w: w.w, h: w.h }
  const keepRatio = w.type === 'image'
  let moved = false
  const sn = (v: number, alt: boolean) => (snap && !alt ? Math.round(v / grid) * grid : v)

  const snapEdge = (raw: number, axis: 'x' | 'y', minVal: number, maxVal: number) => {
    let best: { d: number; pos: number; o: Rect } | null = null
    for (const o of others) {
      const op = axis === 'x' ? o.x : o.y
      const os = axis === 'x' ? o.w : o.h
      for (const target of [op, op + os / 2, op + os]) {
        if (target < minVal || target > maxVal) continue
        const d = Math.abs(raw - target)
        if (d < th && (!best || d < best.d)) best = { d, pos: target, o }
      }
    }
    return best
  }

  track(
    (ev) => {
      if (!moved) {
        moved = true
        s.checkpoint()
        s.setInteracting(true)
      }
      const dx = (ev.clientX - sx) / zoom
      const dy = (ev.clientY - sy) / zoom
      let { x, y, w: nw, h: nh } = r0
      const guides: Guide[] = []
      const allowAlign = showGuides && !ev.altKey
      const rawR = r0.x + r0.w + dx
      const rawB = r0.y + r0.h + dy
      const rawL = r0.x + dx
      const rawT = r0.y + dy

      let hitX: { pos: number; o: Rect } | null = null
      let hitY: { pos: number; o: Rect } | null = null

      if (dir.includes('e')) {
        const edge = allowAlign ? snapEdge(rawR, 'x', r0.x + min.w, Infinity) : null
        if (edge) {
          nw = edge.pos - r0.x
          hitX = edge
        } else {
          nw = Math.max(min.w, sn(rawR, ev.altKey) - r0.x)
          if (allowAlign) {
            const matchW = others.find((o) => o.w >= min.w && Math.abs(rawR - r0.x - o.w) < th)
            if (matchW) nw = matchW.w
          }
        }
      }
      if (dir.includes('s')) {
        const edge = allowAlign ? snapEdge(rawB, 'y', r0.y + min.h, Infinity) : null
        if (edge) {
          nh = edge.pos - r0.y
          hitY = edge
        } else {
          nh = Math.max(min.h, sn(rawB, ev.altKey) - r0.y)
          if (allowAlign) {
            const matchH = others.find((o) => o.h >= min.h && Math.abs(rawB - r0.y - o.h) < th)
            if (matchH) nh = matchH.h
          }
        }
      }
      if (dir.includes('w')) {
        const edge = allowAlign ? snapEdge(rawL, 'x', -Infinity, r0.x + r0.w - min.w) : null
        if (edge) {
          x = edge.pos
          nw = r0.x + r0.w - x
          hitX = edge
        } else {
          const nx = Math.min(sn(rawL, ev.altKey), r0.x + r0.w - min.w)
          nw = r0.x + r0.w - nx
          x = nx
        }
      }
      if (dir.includes('n')) {
        const edge = allowAlign ? snapEdge(rawT, 'y', -Infinity, r0.y + r0.h - min.h) : null
        if (edge) {
          y = edge.pos
          nh = r0.y + r0.h - y
          hitY = edge
        } else {
          const ny = Math.min(sn(rawT, ev.altKey), r0.y + r0.h - min.h)
          nh = r0.y + r0.h - ny
          y = ny
        }
      }
      if ((keepRatio || ev.shiftKey) && dir.length === 2) {
        const ratio = r0.w / r0.h
        nh = Math.round(nw / ratio)
        if (dir.includes('n')) y = r0.y + r0.h - nh
      }
      if (hitX) {
        guides.push({
          axis: 'x',
          pos: hitX.pos,
          from: Math.min(y, hitX.o.y),
          to: Math.max(y + nh, hitX.o.y + hitX.o.h),
        })
      }
      if (hitY) {
        guides.push({
          axis: 'y',
          pos: hitY.pos,
          from: Math.min(x, hitY.o.x),
          to: Math.max(x + nw, hitY.o.x + hitY.o.w),
        })
      }
      s.setWidgets((ws) => ws.map((x2) => (x2.id === id ? { ...x2, x, y, w: nw, h: nh } : x2)))
      s.setGuides(guides)
    },
    () => {
      if (moved) {
        s.setInteracting(false)
        s.setGuides([])
        s.onLayoutMutated()
      }
    },
  )
}

export function startPan(e: { clientX: number; clientY: number }, onEnd?: () => void) {
  const s = useStore.getState()
  const v0 = activeViewport(s)
  const sx = e.clientX
  const sy = e.clientY
  track(
    (ev) => s.setViewport({ zoom: v0.zoom, x: v0.x + ev.clientX - sx, y: v0.y + ev.clientY - sy }),
    () => onEnd?.(),
  )
}

export { track }
