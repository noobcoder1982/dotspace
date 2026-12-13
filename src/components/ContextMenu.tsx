import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDownToLine, ArrowUpToLine, ChevronsDownUp, Copy, Lock, LockOpen, Pencil, Trash2 } from 'lucide-react'
import { useStore, active } from '../store'
import { META } from '../widgets/meta'
import { MenuItem, MenuLabel, MenuSep, MOD, Toggle } from './ui'
import { useOutside } from '../lib/hooks'
import { cn } from '../lib/util'

export default function ContextMenu() {
  const menu = useStore((s) => s.contextMenu)
  const widget = useStore((s) => (s.contextMenu ? active(s).widgets.find((w) => w.id === s.contextMenu!.id) : undefined))
  const selection = useStore((s) => s.selection)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const close = () => useStore.getState().closeContextMenu()
  useOutside(ref, close, !!menu)

  useLayoutEffect(() => {
    if (!menu || !ref.current) return setPos(null)
    const r = ref.current.getBoundingClientRect()
    setPos({
      left: Math.max(8, Math.min(menu.x, innerWidth - r.width - 8)),
      top: Math.max(8, Math.min(menu.y, innerHeight - r.height - 8)),
    })
  }, [menu, widget?.id])

  if (!menu || !widget) return null
  const s = useStore.getState()
  const meta = META[widget.type]
  const multi = selection.length > 1 && selection.includes(widget.id)
  const ids = multi ? selection : [widget.id]
  const run = (fn: () => void) => () => {
    fn()
    close()
  }
  const sizeOf = (k: 'compact' | 'expanded') => meta.sizes[k]
  const isSize = (k: 'compact' | 'expanded') => widget.w === sizeOf(k).w && widget.h === sizeOf(k).h

  return createPortal(
    <div
      ref={ref}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'fixed z-[65] w-[236px] rounded-[6px] border border-line-strong bg-surface p-1 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.45)]',
        pos ? 'animate-pop' : 'invisible',
      )}
      style={pos ?? { left: 0, top: 0 }}
    >
      <div className="flex items-center gap-2 px-2 pb-1.5 pt-1.5">
        <meta.icon size={13} className="text-muted" />
        <span className="truncate text-[12px] font-medium text-fg">{multi ? `${ids.length} widgets` : widget.name}</span>
        <span className="ml-auto font-mono text-[9.5px] uppercase tracking-wider text-faint">{multi ? 'multi' : widget.type}</span>
      </div>
      <MenuSep />
      <MenuItem icon={<Copy size={13} />} hint={`${MOD}D`} onClick={run(() => s.duplicate(ids))}>
        Duplicate
      </MenuItem>
      {!multi && (
        <MenuItem icon={<Pencil size={13} />} onClick={() => s.setRenaming(widget.id)} disabled={!meta.chrome}>
          Rename
        </MenuItem>
      )}
      <MenuItem icon={widget.locked ? <LockOpen size={13} /> : <Lock size={13} />} hint="⇧L" onClick={run(() => s.toggleLock(ids))}>
        {widget.locked ? 'Unlock' : 'Lock'}
      </MenuItem>
      <MenuItem icon={<ArrowUpToLine size={13} />} hint="]" onClick={run(() => s.bringToFront(ids))}>
        Bring to front
      </MenuItem>
      <MenuItem icon={<ArrowDownToLine size={13} />} hint="[" onClick={run(() => s.sendToBack(ids))}>
        Send to back
      </MenuItem>

      {!multi && meta.chrome && (
        <>
          <MenuSep />
          <MenuLabel>Size</MenuLabel>
          <div className="flex gap-1 px-1 pb-1">
            {(['compact', 'expanded'] as const).map((k) => (
              <button
                key={k}
                onClick={() => s.updateWidget(widget.id, { ...sizeOf(k), collapsed: false })}
                className={cn(
                  'h-7 flex-1 rounded-[4px] border text-[11.5px] capitalize transition-colors',
                  isSize(k) ? 'border-coral/60 bg-coral-soft text-fg' : 'border-line text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                {k}
                <span className="ml-1.5 font-mono text-[9.5px] text-faint">
                  {sizeOf(k).w}×{sizeOf(k).h}
                </span>
              </button>
            ))}
          </div>
          <MenuItem icon={<ChevronsDownUp size={13} />} onClick={run(() => s.updateWidget(widget.id, { collapsed: !widget.collapsed }))}>
            {widget.collapsed ? 'Expand' : 'Collapse'}
          </MenuItem>
        </>
      )}

      {!multi && meta.settings && (
        <>
          <MenuSep />
          <MenuLabel>Settings</MenuLabel>
          <div className="space-y-0.5 px-2 pb-1.5">
            {meta.settings.map((st) =>
              st.type === 'toggle' ? (
                <label key={st.key} className="flex h-7 items-center justify-between text-[12px] text-fg-2">
                  {st.label}
                  <Toggle on={!!widget.data[st.key]} label={st.label} onChange={(v) => s.updateData(widget.id, { [st.key]: v }, true)} />
                </label>
              ) : (
                <label key={st.key} className="flex h-7 items-center justify-between gap-3 text-[12px] text-fg-2">
                  <span className="shrink-0">{st.label}</span>
                  <select
                    value={widget.data[st.key] ?? st.options![0].value}
                    onChange={(e) => s.updateData(widget.id, { [st.key]: e.target.value }, true)}
                    className="min-w-0 max-w-[130px] truncate rounded-[4px] border border-line bg-raised px-1.5 py-1 font-mono text-[10.5px] text-fg outline-none"
                  >
                    {st.options!.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ),
            )}
          </div>
        </>
      )}

      <MenuSep />
      <MenuItem icon={<Trash2 size={13} />} danger hint="⌫" disabled={ids.every((id) => active(s).widgets.find((w) => w.id === id)?.locked)} onClick={run(() => s.remove(ids))}>
        Delete
      </MenuItem>
    </div>,
    document.body,
  )
}
