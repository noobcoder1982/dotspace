import { create } from 'zustand'
import type { Guide, Modal, Settings, Tool, Viewport, Widget, WidgetType, Workspace, WorkspaceIcon } from './types'
import { META } from './widgets/meta'
import { createDefaultWorkspaces } from './data/defaults'
import { clamp, uid } from './lib/util'
import { packWidgetsToGrid } from './lib/layout'

export const MIN_ZOOM = 0.2
export const MAX_ZOOM = 3
export const HEADER_H = 40
/** Screen-space chrome reserved by floating UI when fitting content. */
const TOP_UI = 64
const BOTTOM_UI = 88
const HISTORY_LIMIT = 120

interface History {
  past: Widget[][]
  future: Widget[][]
}

interface AddOpts {
  x?: number
  y?: number
  w?: number
  h?: number
  data?: Record<string, unknown>
  center?: boolean
}

export interface State {
  hydrated: boolean
  workspaces: Record<string, Workspace>
  order: string[]
  activeId: string
  settings: Settings

  selection: string[]
  tool: Tool
  spaceHeld: boolean
  interacting: boolean
  guides: Guide[]
  canvasSize: { w: number; h: number }
  animateViewport: boolean
  modal: Modal
  contextMenu: { x: number; y: number; id: string } | null
  renamingId: string | null
  saveStatus: 'saved' | 'saving'
  lastSaved: number | null
  lastAdded: { id: string; type: WidgetType; name: string; count: number; at: number } | null
  clearLastAdded: () => void
  updateNotice: { version: string; url: string } | null
  setUpdateNotice: (u: { version: string; url: string } | null) => void
  layoutDirty: boolean
  setLayoutDirty: (v: boolean) => void
  fixLayout: () => void
  onLayoutMutated: () => void
  history: Record<string, History>

  // workspace
  switchWorkspace: (id: string) => void
  createWorkspace: (name?: string) => void
  renameWorkspace: (id: string, name: string) => void
  deleteWorkspace: (id: string) => void
  resetWorkspace: () => void

  // widgets
  checkpoint: () => void
  setWidgets: (fn: (w: Widget[]) => Widget[], history?: boolean) => void
  addWidget: (type: WidgetType, opts?: AddOpts) => string
  updateWidget: (id: string, patch: Partial<Widget>, history?: boolean) => void
  updateData: (id: string, patch: Record<string, unknown>, history?: boolean) => void
  duplicate: (ids?: string[]) => void
  remove: (ids?: string[]) => void
  toggleLock: (ids?: string[]) => void
  bringToFront: (ids?: string[]) => void
  sendToBack: (ids?: string[]) => void
  nudge: (dx: number, dy: number) => void
  undo: () => void
  redo: () => void

  // selection & tools
  select: (ids: string[]) => void
  setTool: (t: Tool) => void
  setSpace: (v: boolean) => void
  setGuides: (g: Guide[]) => void
  setInteracting: (v: boolean) => void
  setModal: (m: Modal) => void
  openContextMenu: (x: number, y: number, id: string) => void
  closeContextMenu: () => void
  setRenaming: (id: string | null) => void
  setSettings: (s: Partial<Settings>) => void

  // viewport
  setCanvasSize: (w: number, h: number) => void
  setViewport: (v: Viewport, animate?: boolean) => void
  zoomAt: (zoom: number, px: number, py: number, animate?: boolean) => void
  zoomByAt: (factor: number, px: number, py: number, animate?: boolean) => void
  zoomBy: (factor: number) => void
  zoomTo: (zoom: number) => void
  zoomToFit: (ids?: string[], animate?: boolean) => void
  focusWidget: (id: string) => void
  viewportCenter: () => { x: number; y: number }
}

const defaults = createDefaultWorkspaces()

export const active = (s: State) => s.workspaces[s.activeId]
const DEFAULT_VP: Viewport = { x: 0, y: 0, zoom: 1 }
export const activeViewport = (s: State): Viewport => active(s)?.viewport ?? DEFAULT_VP

type VpAnim =
  | { kind: 'anchor'; targetZoom: number; px: number; py: number; wx: number; wy: number; lastTs: number }
  | { kind: 'target'; target: Viewport; lastTs: number }

let vpRaf = 0
let vpAnim: VpAnim | null = null

export const useStore = create<State>()((set, get) => {
  const ws = () => active(get())
  const sel = (ids?: string[]) => ids ?? get().selection
  const writeViewport = (v: Viewport) => {
    const w = ws()
    set({ workspaces: { ...get().workspaces, [w.id]: { ...w, viewport: v } } })
  }
  const stopVpAnim = () => {
    if (vpRaf) cancelAnimationFrame(vpRaf)
    vpRaf = 0
    vpAnim = null
  }
  const currentTargetZoom = () =>
    vpAnim?.kind === 'anchor' ? vpAnim.targetZoom : vpAnim?.kind === 'target' ? vpAnim.target.zoom : activeViewport(get()).zoom
  const stepVpAnim = (ts: number) => {
    vpRaf = 0
    if (!vpAnim) return
    const dt = Math.min(0.05, Math.max(0.001, (ts - vpAnim.lastTs) / 1000))
    vpAnim.lastTs = ts
    const alpha = 1 - Math.exp(-18 * dt)
    const v = activeViewport(get())
    if (vpAnim.kind === 'anchor') {
      const logCur = Math.log(v.zoom)
      const logDst = Math.log(vpAnim.targetZoom)
      if (Math.abs(logDst - logCur) < 0.0005) {
        const z = vpAnim.targetZoom
        writeViewport({ zoom: z, x: vpAnim.px - vpAnim.wx * z, y: vpAnim.py - vpAnim.wy * z })
        vpAnim = null
        return
      }
      const zoom = Math.exp(logCur + (logDst - logCur) * alpha)
      writeViewport({ zoom, x: vpAnim.px - vpAnim.wx * zoom, y: vpAnim.py - vpAnim.wy * zoom })
    } else {
      const t = vpAnim.target
      const logCur = Math.log(v.zoom)
      const logDst = Math.log(t.zoom)
      if (Math.abs(logDst - logCur) < 0.0005 && Math.abs(t.x - v.x) < 0.25 && Math.abs(t.y - v.y) < 0.25) {
        writeViewport(t)
        vpAnim = null
        return
      }
      const zoom = Math.exp(logCur + (logDst - logCur) * alpha)
      writeViewport({ zoom, x: v.x + (t.x - v.x) * alpha, y: v.y + (t.y - v.y) * alpha })
    }
    vpRaf = requestAnimationFrame(stepVpAnim)
  }

  const pushPast = (wsId: string, widgets: Widget[]) => {
    const h = get().history[wsId] ?? { past: [], future: [] }
    set({
      history: { ...get().history, [wsId]: { past: [...h.past, widgets].slice(-HISTORY_LIMIT), future: [] } },
    })
  }

  const writeWidgets = (widgets: Widget[]) => {
    const w = ws()
    set({ workspaces: { ...get().workspaces, [w.id]: { ...w, widgets } } })
  }

  const maxZ = () => ws().widgets.reduce((m, w) => Math.max(m, w.z), 0)
  const minZ = () => ws().widgets.reduce((m, w) => Math.min(m, w.z), 0)

  return {
    hydrated: false,
    workspaces: Object.fromEntries(defaults.map((w) => [w.id, w])),
    order: defaults.map((w) => w.id),
    activeId: defaults[0].id,
    settings: {
      snap: true,
      grid: 8,
      guides: true,
      font: 'windows',
      theme: 'dark',
      accent: '#dc7a63',
      bgImage: '',
      bgBlur: 0,
      bgPattern: 'dots',
      dotSize: 1,
      gridThickness: 1,
      showOrigin: true,
      musicStyle: 'classic',
      musicBlur: true,
      coverGlow: true,
      lyricsTranslit: false,
      layoutMode: 'semi',
      showFixLayout: false,
      dockStyle: 'pill',
      profileName: 'Ava Chen',
    },

    selection: [],
    tool: 'select',
    spaceHeld: false,
    interacting: false,
    guides: [],
    canvasSize: { w: 0, h: 0 },
    animateViewport: false,
    modal: null,
    contextMenu: null,
    renamingId: null,
    saveStatus: 'saved',
    lastSaved: null,
    lastAdded: null,
    clearLastAdded: () => set({ lastAdded: null }),
    updateNotice: null,
    setUpdateNotice: (updateNotice) => set({ updateNotice }),
    layoutDirty: false,
    setLayoutDirty: (layoutDirty) => set({ layoutDirty }),
    fixLayout: () => {
      const w = ws()
      const maxW = Math.max(920, Math.round(((get().canvasSize.w || 1200) - 180) / 8) * 8)
      pushPast(w.id, w.widgets)
      writeWidgets(packWidgetsToGrid(w.widgets, maxW, 24, get().settings.grid))
      set({ layoutDirty: false })
    },
    onLayoutMutated: () => {
      const mode = get().settings.layoutMode ?? 'semi'
      if (mode === 'auto') {
        const w = ws()
        const maxW = Math.max(920, Math.round(((get().canvasSize.w || 1200) - 180) / 8) * 8)
        writeWidgets(packWidgetsToGrid(w.widgets, maxW, 24, get().settings.grid))
        if (get().layoutDirty) set({ layoutDirty: false })
      } else {
        set({ layoutDirty: true })
      }
    },
    history: {},

    switchWorkspace: (id) => {
      if (!get().workspaces[id] || id === get().activeId) return
      stopVpAnim()
      set({ activeId: id, selection: [], contextMenu: null, guides: [], renamingId: null, layoutDirty: false })
    },
    createWorkspace: (name) => {
      const id = uid()
      const w: Workspace = {
        id,
        name: name || `Workspace ${get().order.length + 1}`,
        icon: 'folder' as WorkspaceIcon,
        widgets: [],
        viewport: { x: get().canvasSize.w / 2 - 200, y: get().canvasSize.h / 2 - 150, zoom: 1 },
      }
      set({ workspaces: { ...get().workspaces, [id]: w }, order: [...get().order, id] })
      get().switchWorkspace(id)
      const c = get().viewportCenter()
      get().addWidget('notes', {
        x: c.x - 148,
        y: c.y - 120,
        data: { text: 'A fresh canvas.\n\nPress + to open the widget library,\nor drag with H / Space to pan.' },
      })
      set({ history: { ...get().history, [id]: { past: [], future: [] } }, selection: [] })
    },
    renameWorkspace: (id, name) => {
      const w = get().workspaces[id]
      if (!w || !name.trim()) return
      set({ workspaces: { ...get().workspaces, [id]: { ...w, name: name.trim() } } })
    },
    deleteWorkspace: (id) => {
      const { order, workspaces } = get()
      if (order.length <= 1) return
      const nextOrder = order.filter((o) => o !== id)
      const rest = { ...workspaces }
      delete rest[id]
      set({ workspaces: rest, order: nextOrder, activeId: get().activeId === id ? nextOrder[0] : get().activeId, selection: [] })
    },
    resetWorkspace: () => {
      const w = ws()
      const fresh = createDefaultWorkspaces().find((d) => d.name === w.name)
      pushPast(w.id, w.widgets)
      writeWidgets(fresh ? fresh.widgets : [])
      set({ selection: [] })
      requestAnimationFrame(() => get().zoomToFit(undefined, true))
    },

    checkpoint: () => pushPast(get().activeId, ws().widgets),
    setWidgets: (fn, history = false) => {
      if (history) pushPast(get().activeId, ws().widgets)
      writeWidgets(fn(ws().widgets))
    },
    addWidget: (type, opts = {}) => {
      const meta = META[type]
      const w = opts.w ?? meta.sizes.expanded.w
      const h = opts.h ?? meta.sizes.expanded.h
      const g = get().settings.grid
      let x = opts.x
      let y = opts.y
      if (x === undefined || y === undefined) {
        const existing = ws().widgets
        const c = get().viewportCenter()
        if (!existing.length) {
          x = 0
          y = 0
        } else {
          const gap = 24
          const overlaps = (ax: number, ay: number) =>
            existing.some((e) => {
              const eh = e.collapsed ? HEADER_H : e.h
              return ax < e.x + e.w + gap / 2 && ax + w + gap / 2 > e.x && ay < e.y + eh + gap / 2 && ay + h + gap / 2 > e.y
            })
          const candidates: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }]
          for (const e of existing) {
            const eh = e.collapsed ? HEADER_H : e.h
            candidates.push({ x: e.x + e.w + gap, y: e.y })
            candidates.push({ x: e.x, y: e.y + eh + gap })
            candidates.push({ x: e.x - w - gap, y: e.y })
          }
          const valid = candidates
            .map((p) => ({ x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g }))
            .filter((p) => !overlaps(p.x, p.y))
          if (valid.length) {
            valid.sort((a, b) => {
              const da = Math.hypot(a.x + w / 2 - c.x, a.y + h / 2 - c.y)
              const db = Math.hypot(b.x + w / 2 - c.x, b.y + h / 2 - c.y)
              return da - db
            })
            x = valid[0].x
            y = valid[0].y
          } else {
            x = Math.round((c.x - w / 2) / g) * g
            y = Math.round((c.y - h / 2) / g) * g
          }
        }
      }
      const count = ws().widgets.filter((e) => e.type === type).length
      const widget: Widget = {
        id: uid(),
        type,
        name: count ? `${meta.name} ${count + 1}` : meta.name,
        x: Math.round(x / g) * g,
        y: Math.round(y / g) * g,
        w,
        h,
        z: maxZ() + 1,
        data: { ...meta.defaultData(), ...(opts.data ?? {}) },
      }
      pushPast(get().activeId, ws().widgets)
      const nextWidgets = [...ws().widgets, widget]
      const mode = get().settings.layoutMode ?? 'semi'
      if (mode === 'auto') {
        const maxW = Math.max(920, Math.round(((get().canvasSize.w || 1200) - 180) / 8) * 8)
        writeWidgets(packWidgetsToGrid(nextWidgets, maxW, 24, g))
      } else {
        writeWidgets(nextWidgets)
      }
      const prev = get().lastAdded
      const now = Date.now()
      const nextCount = prev && prev.type === type && now - prev.at < 3000 ? prev.count + 1 : 1
      set({
        selection: [widget.id],
        lastAdded: { id: widget.id, type, name: meta.name, count: nextCount, at: now },
      })
      return widget.id
    },
    updateWidget: (id, patch, history = true) => {
      if (history) pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)))
    },
    updateData: (id, patch, history = false) => {
      const wsId = get().activeId
      if (history) {
        pushPast(wsId, ws().widgets)
      } else {
        // Untracked edits (typing, playback) are carried into history snapshots so
        // undoing a layout change never reverts content typed afterwards.
        const h = get().history[wsId]
        if (h) {
          const patchSnap = (snap: Widget[]) =>
            snap.map((w) => (w.id === id ? { ...w, data: { ...w.data, ...patch } } : w))
          set({ history: { ...get().history, [wsId]: { past: h.past.map(patchSnap), future: h.future.map(patchSnap) } } })
        }
      }
      writeWidgets(ws().widgets.map((w) => (w.id === id ? { ...w, data: { ...w.data, ...patch } } : w)))
    },
    duplicate: (ids) => {
      const targets = ws().widgets.filter((w) => sel(ids).includes(w.id))
      if (!targets.length) return
      let z = maxZ()
      const copies = targets.map((w) => ({
        ...w,
        id: uid(),
        name: `${w.name} copy`,
        x: w.x + 24,
        y: w.y + 24,
        z: ++z,
        locked: false,
        data: structuredClone(w.data),
      }))
      pushPast(get().activeId, ws().widgets)
      writeWidgets([...ws().widgets, ...copies])
      set({ selection: copies.map((c) => c.id) })
    },
    remove: (ids) => {
      const kill = new Set(ws().widgets.filter((w) => sel(ids).includes(w.id) && !w.locked).map((w) => w.id))
      if (!kill.size) return
      pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.filter((w) => !kill.has(w.id)))
      set({ selection: get().selection.filter((s) => !kill.has(s)), contextMenu: null })
    },
    toggleLock: (ids) => {
      const t = sel(ids)
      const targets = ws().widgets.filter((w) => t.includes(w.id))
      const lock = targets.some((w) => !w.locked)
      pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.map((w) => (t.includes(w.id) ? { ...w, locked: lock } : w)))
    },
    bringToFront: (ids) => {
      const t = sel(ids)
      let z = maxZ()
      pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.map((w) => (t.includes(w.id) ? { ...w, z: ++z } : w)))
    },
    sendToBack: (ids) => {
      const t = sel(ids)
      let z = minZ() - t.length
      pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.map((w) => (t.includes(w.id) ? { ...w, z: z++ } : w)))
    },
    nudge: (dx, dy) => {
      const t = get().selection
      if (!t.length) return
      pushPast(get().activeId, ws().widgets)
      writeWidgets(ws().widgets.map((w) => (t.includes(w.id) && !w.locked ? { ...w, x: w.x + dx, y: w.y + dy } : w)))
    },
    undo: () => {
      const id = get().activeId
      const h = get().history[id]
      if (!h?.past.length) return
      const prev = h.past[h.past.length - 1]
      set({
        history: { ...get().history, [id]: { past: h.past.slice(0, -1), future: [ws().widgets, ...h.future] } },
      })
      writeWidgets(prev)
      set({ selection: get().selection.filter((s) => prev.some((w) => w.id === s)) })
    },
    redo: () => {
      const id = get().activeId
      const h = get().history[id]
      if (!h?.future.length) return
      const [next, ...rest] = h.future
      set({ history: { ...get().history, [id]: { past: [...h.past, ws().widgets], future: rest } } })
      writeWidgets(next)
      set({ selection: get().selection.filter((s) => next.some((w) => w.id === s)) })
    },

    select: (ids) => set({ selection: ids }),
    setTool: (tool) => set({ tool }),
    setSpace: (spaceHeld) => get().spaceHeld !== spaceHeld && set({ spaceHeld }),
    setGuides: (guides) => set({ guides }),
    setInteracting: (interacting) => set({ interacting }),
    setModal: (modal) => set({ modal, contextMenu: null }),
    openContextMenu: (x, y, id) => set({ contextMenu: { x, y, id } }),
    closeContextMenu: () => set({ contextMenu: null }),
    setRenaming: (renamingId) => set({ renamingId, contextMenu: null }),
    setSettings: (s) => {
      const next = { ...get().settings, ...s }
      set({ settings: next })
      if (s.layoutMode === 'auto') {
        const w = ws()
        const maxW = Math.max(920, Math.round(((get().canvasSize.w || 1200) - 180) / 8) * 8)
        writeWidgets(packWidgetsToGrid(w.widgets, maxW, 24, next.grid))
        set({ layoutDirty: false })
      }
    },

    setCanvasSize: (w, h) => set({ canvasSize: { w, h } }),
    setViewport: (v, animate = false) => {
      if (!animate) {
        stopVpAnim()
        writeViewport(v)
        return
      }
      vpAnim = { kind: 'target', target: v, lastTs: performance.now() }
      if (!vpRaf) vpRaf = requestAnimationFrame(stepVpAnim)
    },
    zoomAt: (zoom, px, py, animate = false) => {
      const v = activeViewport(get())
      const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM)
      if (!animate) {
        stopVpAnim()
        const k = z / v.zoom
        writeViewport({ zoom: z, x: px - (px - v.x) * k, y: py - (py - v.y) * k })
        return
      }
      vpAnim = {
        kind: 'anchor',
        targetZoom: z,
        px,
        py,
        wx: (px - v.x) / v.zoom,
        wy: (py - v.y) / v.zoom,
        lastTs: performance.now(),
      }
      if (!vpRaf) vpRaf = requestAnimationFrame(stepVpAnim)
    },
    zoomByAt: (factor, px, py, animate = true) => {
      get().zoomAt(currentTargetZoom() * factor, px, py, animate)
    },
    zoomBy: (factor) => {
      const { w, h } = get().canvasSize
      get().zoomAt(currentTargetZoom() * factor, w / 2, h / 2, true)
    },
    zoomTo: (zoom) => {
      const { w, h } = get().canvasSize
      get().zoomAt(zoom, w / 2, h / 2, true)
    },
    zoomToFit: (ids, animate = true) => {
      const { w: cw, h: ch } = get().canvasSize
      const list = ws().widgets.filter((w) => !ids || ids.includes(w.id))
      if (!list.length || !cw) {
        get().setViewport({ x: cw / 2, y: ch / 2, zoom: 1 }, animate)
        return
      }
      const x0 = Math.min(...list.map((w) => w.x))
      const y0 = Math.min(...list.map((w) => w.y))
      const x1 = Math.max(...list.map((w) => w.x + w.w))
      const y1 = Math.max(...list.map((w) => w.y + (w.collapsed ? HEADER_H : w.h)))
      const availW = cw - 96
      const availH = ch - TOP_UI - BOTTOM_UI - 32
      const zoom = clamp(Math.min(availW / (x1 - x0), availH / (y1 - y0), 1), MIN_ZOOM, MAX_ZOOM)
      const cy = TOP_UI + 16 + availH / 2
      get().setViewport({ zoom, x: cw / 2 - ((x0 + x1) / 2) * zoom, y: cy - ((y0 + y1) / 2) * zoom }, animate)
    },
    focusWidget: (id) => {
      const w = ws().widgets.find((x) => x.id === id)
      if (!w) return
      const { w: cw, h: ch } = get().canvasSize
      const v = activeViewport(get())
      const fits = w.w * v.zoom < cw - 120 && w.h * v.zoom < ch - TOP_UI - BOTTOM_UI
      if (!fits) return get().zoomToFit([id])
      get().setViewport(
        { zoom: v.zoom, x: cw / 2 - (w.x + w.w / 2) * v.zoom, y: ch / 2 - (w.y + w.h / 2) * v.zoom },
        true,
      )
      set({ selection: [id] })
    },
    viewportCenter: () => {
      const { w, h } = get().canvasSize
      const v = activeViewport(get())
      return { x: (w / 2 - v.x) / v.zoom, y: (h / 2 - v.y) / v.zoom }
    },
  }
})
