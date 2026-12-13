import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, active, activeViewport } from '../store'
import WidgetFrame from './WidgetFrame'
import { META } from '../widgets/meta'
import { effH, isPanGesture, startPan, track } from '../lib/interactions'
import { pickImage } from '../lib/image'
import { cn } from '../lib/util'

export async function placeImage(at?: { x: number; y: number }) {
  const img = await pickImage()
  const s = useStore.getState()
  s.setTool('select')
  if (!img) return
  const scale = Math.min(1, 420 / img.w, 320 / img.h)
  const w = Math.round(img.w * scale)
  const h = Math.round(img.h * scale)
  const c = at ?? s.viewportCenter()
  s.addWidget('image', { x: c.x - w / 2, y: c.y - h / 2, w, h, data: { src: img.src } })
}

export default function Canvas() {
  const ref = useRef<HTMLDivElement>(null)
  const vp = useStore(activeViewport)
  const hasViewport = useStore((s) => !!active(s).viewport)
  const widgets = useStore((s) => active(s).widgets)
  const activeId = useStore((s) => s.activeId)
  const tool = useStore((s) => s.tool)
  const spaceHeld = useStore((s) => s.spaceHeld)
  const guides = useStore((s) => s.guides)
  const animate = useStore((s) => s.animateViewport)
  const canvasW = useStore((s) => s.canvasSize.w)
  const settings = useStore((s) => s.settings)
  const [panning, setPanning] = useState(false)
  const [marquee, setMarquee] = useState<null | { x0: number; y0: number; x1: number; y1: number }>(null)

  // Track canvas size for zoom anchoring and fit calculations.
  useEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(([e]) => useStore.getState().setCanvasSize(e.contentRect.width, e.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // First visit to a workspace: frame its content.
  useEffect(() => {
    if (canvasW > 0 && !hasViewport) useStore.getState().zoomToFit(undefined, false)
  }, [canvasW, hasViewport, activeId])

  // Wheel: Ctrl/Cmd + wheel zooms around cursor; plain wheel pans (Shift + wheel pans horizontally). Scrollable widget bodies keep native scroll.
  useEffect(() => {
    const el = ref.current!
    const onWheel = (e: WheelEvent) => {
      const s = useStore.getState()
      if (s.modal) return
      const t = e.target as HTMLElement
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const sc = t.closest('[data-scroll]') as HTMLElement | null
        if (sc && sc.scrollHeight > sc.clientHeight + 1) return
      }
      e.preventDefault()
      const v = activeViewport(s)
      if (e.ctrlKey || e.metaKey) {
        const r = el.getBoundingClientRect()
        const unit = e.deltaMode === 1 ? 16 : 1
        const step = Math.max(-0.2, Math.min(0.2, -e.deltaY * unit * 0.0018))
        const k = Math.exp(step)
        s.zoomByAt(k, e.clientX - r.left, e.clientY - r.top, true)
        return
      }
      const unit = e.deltaMode === 1 ? 16 : 1
      if (e.shiftKey) {
        s.setViewport({ ...v, x: v.x - (e.deltaX || e.deltaY) * unit, y: v.y })
        return
      }
      s.setViewport({ ...v, x: v.x - e.deltaX * unit, y: v.y - e.deltaY * unit })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const toWorld = (cx: number, cy: number) => {
    const r = ref.current!.getBoundingClientRect()
    const v = activeViewport(useStore.getState())
    return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom, px: cx - r.left, py: cy - r.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    const s = useStore.getState()
    s.closeContextMenu()
    const ae = document.activeElement as HTMLElement | null
    if (ae && ae !== document.body) ae.blur()

    if (isPanGesture(e)) {
      e.preventDefault()
      setPanning(true)
      startPan(e, () => setPanning(false))
      return
    }
    if (e.button !== 0) return
    e.preventDefault()
    const p = toWorld(e.clientX, e.clientY)
    const g = s.settings.grid
    const snap = (v: number) => (s.settings.snap ? Math.round(v / g) * g : v)

    if (s.tool === 'text') {
      s.addWidget('text', { x: snap(p.x), y: snap(p.y - 14), w: 240, h: 40, data: { autoEdit: true } })
      s.setTool('select')
      return
    }
    if (s.tool === 'image') {
      placeImage({ x: p.x, y: p.y })
      return
    }
    if (s.tool === 'shape') {
      const x0 = snap(p.x)
      const y0 = snap(p.y)
      const id = s.addWidget('shape', { x: x0, y: y0, w: 1, h: 1 })
      let dragged = false
      track(
        (ev) => {
          const q = toWorld(ev.clientX, ev.clientY)
          const x1 = snap(q.x)
          const y1 = snap(q.y)
          dragged = true
          s.setWidgets((ws) =>
            ws.map((w) =>
              w.id === id
                ? { ...w, x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.max(8, Math.abs(x1 - x0)), h: Math.max(8, Math.abs(y1 - y0)) }
                : w,
            ),
          )
        },
        () => {
          const w = active(useStore.getState()).widgets.find((x) => x.id === id)
          if (!dragged || (w && w.w < 12 && w.h < 12)) {
            const d = META.shape.sizes.compact
            s.setWidgets((ws) => ws.map((x) => (x.id === id ? { ...x, x: x0 - d.w / 2, y: y0 - d.h / 2, w: d.w, h: d.h } : x)))
          }
          s.setTool('select')
        },
      )
      return
    }

    // Selection marquee
    const base = e.shiftKey ? s.selection : []
    if (!e.shiftKey) s.select([])
    const m = { x0: p.px, y0: p.py, x1: p.px, y1: p.py }
    setMarquee(m)
    const all = active(s).widgets
    track(
      (ev) => {
        const q = toWorld(ev.clientX, ev.clientY)
        m.x1 = q.px
        m.y1 = q.py
        setMarquee({ ...m })
        const a = toWorld(Math.min(e.clientX, ev.clientX), Math.min(e.clientY, ev.clientY))
        const b = toWorld(Math.max(e.clientX, ev.clientX), Math.max(e.clientY, ev.clientY))
        const hit = all
          .filter((w) => w.x < b.x && w.x + w.w > a.x && w.y < b.y && w.y + effH(w) > a.y)
          .map((w) => w.id)
        s.select([...new Set([...base, ...hit])])
      },
      () => setMarquee(null),
    )
  }

  const panMode = tool === 'hand' || spaceHeld || panning

  // Dot grid / gridlines track the viewport; spacing doubles when zoomed far out to stay calm.
  const bg = useMemo(() => {
    const pattern = settings.bgPattern ?? 'dots'
    if (pattern === 'none') return {}
    let step = 24 * vp.zoom
    while (step < 12) step *= 2
    const isLight = settings.theme === 'light'
    const ink = isLight ? 'rgba(24,24,27,0.12)' : 'rgba(241,237,230,0.11)'
    if (pattern === 'grid') {
      const lw = Math.max(0.5, Math.min(3, settings.gridThickness ?? 1))
      return {
        backgroundImage: `linear-gradient(to right, ${ink} ${lw}px, transparent ${lw}px), linear-gradient(to bottom, ${ink} ${lw}px, transparent ${lw}px)`,
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: `${vp.x}px ${vp.y}px`,
      }
    }
    const baseDot = settings.dotSize ?? 1
    if (baseDot <= 0) return {}
    const r = Math.max(0.5, Math.min(3, baseDot * Math.max(0.7, Math.min(1.25, vp.zoom))))
    return {
      backgroundImage: `radial-gradient(circle at center, ${ink} ${r}px, transparent ${r + 0.5}px)`,
      backgroundSize: `${step}px ${step}px`,
      backgroundPosition: `${vp.x - step / 2}px ${vp.y - step / 2}px`,
    }
  }, [vp.x, vp.y, vp.zoom, settings.bgPattern, settings.dotSize, settings.gridThickness, settings.theme])

  const chromeIndex = useMemo(() => {
    const m = new Map<string, number>()
    let i = 0
    for (const w of widgets) if (META[w.type].chrome) m.set(w.id, ++i)
    return m
  }, [widgets])

  const ease = animate ? 'transform 240ms cubic-bezier(.2,.7,.2,1), background-position 240ms cubic-bezier(.2,.7,.2,1)' : undefined

  return (
    <div
      ref={ref}
      data-pan={panMode || undefined}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      onAuxClick={(e) => e.preventDefault()}
      className={cn(
        'absolute inset-0 overflow-hidden bg-canvas touch-none',
        panMode ? (panning ? 'cursor-grabbing' : 'cursor-grab') : tool === 'select' ? 'cursor-default' : 'cursor-crosshair',
        '[&[data-pan]_[data-widget]_*]:pointer-events-none',
      )}
    >
      {settings.bgImage && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            src={settings.bgImage}
            alt=""
            className="size-full scale-105 object-cover"
            style={{ filter: settings.bgBlur ? `blur(${settings.bgBlur}px)` : undefined }}
          />
          <div className={cn('absolute inset-0', settings.theme === 'light' ? 'bg-white/35' : 'bg-black/45')} />
        </div>
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ ...bg, transition: animate ? 'background-position 240ms cubic-bezier(.2,.7,.2,1), background-size 240ms' : undefined }}
      />
      <div
        className="absolute left-0 top-0 z-[2] origin-top-left will-change-transform"
        style={{ transform: `translate3d(${vp.x}px, ${vp.y}px, 0) scale(${vp.zoom})`, transition: ease }}
      >
        {/* world origin marker */}
        {settings.showOrigin !== false && (
          <div className="pointer-events-none absolute -left-[3px] -top-[3px] size-[6px] rounded-full border border-faint/50" />
        )}
        {widgets.map((w) => (
          <WidgetFrame key={w.id} id={w.id} index={chromeIndex.get(w.id) ?? 0} />
        ))}
        {guides.map((g, i) => (
          <div
            key={i}
            className="pointer-events-none absolute bg-coral"
            style={
              g.axis === 'x'
                ? { left: g.pos, top: g.from - 12, width: 1 / vp.zoom, height: g.to - g.from + 24, zIndex: 99999 }
                : { top: g.pos, left: g.from - 12, height: 1 / vp.zoom, width: g.to - g.from + 24, zIndex: 99999 }
            }
          />
        ))}
      </div>

      {marquee && (
        <div
          className="pointer-events-none absolute border border-coral/70 bg-coral/[0.06]"
          style={{
            left: Math.min(marquee.x0, marquee.x1),
            top: Math.min(marquee.y0, marquee.y1),
            width: Math.abs(marquee.x1 - marquee.x0),
            height: Math.abs(marquee.y1 - marquee.y0),
          }}
        />
      )}

      {widgets.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <div className="label !text-faint">Empty canvas</div>
            <div className="mt-2 text-[13px] text-muted">
              Press <kbd className="rounded border border-line-strong px-1 font-mono text-[11px] text-fg-2">+</kbd> to add a widget
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
