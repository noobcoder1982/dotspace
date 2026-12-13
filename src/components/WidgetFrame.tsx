import { memo, useCallback } from 'react'
import { useStore, active, activeViewport } from '../store'
import { META } from '../widgets/meta'
import { COMPONENTS } from '../widgets/registry'
import WidgetChrome from './WidgetChrome'
import { effH, isInteractive, isPanGesture, startDrag, startResize, type Dir } from '../lib/interactions'
import { cn } from '../lib/util'

const CORNERS: Dir[] = ['nw', 'ne', 'sw', 'se']
const EDGES: Dir[] = ['n', 's', 'e', 'w']
const CURSOR: Record<Dir, string> = {
  n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
  ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize',
}

function WidgetFrame({ id, index }: { id: string; index: number }) {
  const w = useStore((s) => active(s).widgets.find((x) => x.id === id))
  const selected = useStore((s) => s.selection.includes(id))
  const solo = useStore((s) => s.selection.length === 1 && s.selection[0] === id)
  const zoom = useStore((s) => activeViewport(s).zoom)
  const interacting = useStore((s) => s.interacting)
  const renaming = useStore((s) => s.renamingId === id)

  const update = useCallback(
    (patch: Record<string, unknown>, history?: boolean) => useStore.getState().updateData(id, patch, history),
    [id],
  )

  if (!w) return null
  const meta = META[w.type]
  const Comp = COMPONENTS[w.type]
  const h = effH(w)

  const onPointerDown = (e: React.PointerEvent) => {
    if (isPanGesture(e)) return // let the canvas pan
    e.stopPropagation()
    const s = useStore.getState()
    s.closeContextMenu()
    if (e.button !== 0) return
    if (isInteractive(e.target)) {
      if (!s.selection.includes(id)) s.select([id])
      return
    }
    const ae = document.activeElement as HTMLElement | null
    if (ae && ae !== document.body && !e.currentTarget.contains(ae)) ae.blur()
    if (s.tool !== 'select') s.setTool('select')
    startDrag(e, id)
  }

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const s = useStore.getState()
    if (!s.selection.includes(id)) s.select([id])
    s.openContextMenu(e.clientX, e.clientY, id)
  }

  const inv = 1 / zoom
  const handle = 8 * inv

  return (
    <div
      data-widget={id}
      data-selected={selected}
      className={cn(
        'group/w absolute',
        !interacting && 'transition-[left,top,width,height] duration-200 ease-[cubic-bezier(.2,.7,.2,1)]',
      )}
      style={{ left: w.x, top: w.y, width: w.w, height: h, zIndex: w.z }}
      onPointerDown={onPointerDown}
      onContextMenu={onContextMenu}
    >
      {meta.chrome ? (
        <WidgetChrome
          widget={w}
          index={index}
          selected={selected}
          renaming={renaming}
          onRename={(name) => {
            const s = useStore.getState()
            if (name && name.trim() && name !== w.name) s.updateWidget(id, { name: name.trim() })
            s.setRenaming(null)
          }}
          onCollapse={() => useStore.getState().updateWidget(id, { collapsed: !w.collapsed })}
          onMenu={(el) => {
            const r = el.getBoundingClientRect()
            useStore.getState().select([id])
            useStore.getState().openContextMenu(r.right - 4, r.bottom + 6, id)
          }}
        >
          <Comp id={id} data={w.data} width={w.w} height={w.h} update={update} />
        </WidgetChrome>
      ) : (
        <div className="size-full">
          <Comp id={id} data={w.data} width={w.w} height={w.h} update={update} />
        </div>
      )}

      {/* hover / selection outline */}
      <div
        className={cn(
          'pointer-events-none absolute -inset-px rounded-[7px] transition-opacity duration-100',
          selected ? 'opacity-100' : 'opacity-0 group-hover/w:opacity-60',
          !meta.chrome && 'rounded-[3px]',
        )}
        style={{ boxShadow: `0 0 0 ${1.5 * inv}px var(--color-coral)` }}
      />

      {solo && (
        <>
          <div
            className="pointer-events-none absolute bottom-full left-0 flex origin-bottom-left items-center gap-2 whitespace-nowrap pb-1.5 font-mono text-[10.5px]"
            style={{ transform: `scale(${inv})` }}
          >
            <span className="text-coral">{w.name}</span>
            <span className="tnum text-faint">
              {Math.round(w.w)} × {Math.round(h)}
            </span>
            {w.locked && <span className="text-faint">· locked</span>}
          </div>
          {!w.locked &&
            EDGES.filter((d) => !w.collapsed || d === 'e' || d === 'w').map((d) => (
              <div
                key={d}
                onPointerDown={(e) => startResize(e, id, d)}
                className="absolute"
                style={{
                  cursor: CURSOR[d],
                  ...(d === 'n' || d === 's'
                    ? { left: handle, right: handle, height: handle, [d === 'n' ? 'top' : 'bottom']: -handle / 2 }
                    : { top: handle, bottom: handle, width: handle, [d === 'w' ? 'left' : 'right']: -handle / 2 }),
                }}
              />
            ))}
          {!w.locked &&
            !w.collapsed &&
            CORNERS.map((d) => (
              <div
                key={d}
                onPointerDown={(e) => startResize(e, id, d)}
                className="absolute rounded-[1px] bg-fg"
                style={{
                  width: handle,
                  height: handle,
                  cursor: CURSOR[d],
                  boxShadow: `0 0 0 ${1.5 * inv}px var(--color-coral)`,
                  [d.includes('n') ? 'top' : 'bottom']: -handle / 2,
                  [d.includes('w') ? 'left' : 'right']: -handle / 2,
                }}
              />
            ))}
        </>
      )}
    </div>
  )
}

export default memo(WidgetFrame)
