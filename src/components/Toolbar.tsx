import { useRef, useState, type ReactNode } from 'react'
import { Hand, Image as ImageIcon, LayoutGrid, Lock, MousePointer2, Plus, Type } from 'lucide-react'
import { useStore, active } from '../store'
import type { Tool } from '../types'
import { META } from '../widgets/meta'
import { Popover, Tooltip, Kbd } from './ui'
import { placeImage } from './Canvas'
import { cn } from '../lib/util'

const TOOLS: { id: Tool; label: string; key: string; icon: ReactNode }[] = [
  { id: 'select', label: 'Select', key: 'V', icon: <MousePointer2 size={16} /> },
  { id: 'hand', label: 'Hand', key: 'H', icon: <Hand size={16} /> },
  { id: 'text', label: 'Text', key: 'T', icon: <Type size={16} /> },
  { id: 'image', label: 'Image', key: 'I', icon: <ImageIcon size={16} /> },
]

function Layers({ onDone }: { onDone: () => void }) {
  const widgets = useStore((s) => active(s).widgets)
  const selection = useStore((s) => s.selection)
  const s = useStore.getState()
  const sorted = [...widgets].sort((a, b) => b.z - a.z)
  return (
    <div className="w-[260px]">
      <div className="flex items-center justify-between px-2 pb-1.5 pt-1.5">
        <span className="label !text-[9.5px]">On this canvas</span>
        <span className="font-mono text-[10px] text-faint">{widgets.length}</span>
      </div>
      <div className="scroll-thin max-h-[320px] overflow-y-auto">
        {sorted.map((w) => {
          const Icon = META[w.type].icon
          return (
            <div
              key={w.id}
              className={cn(
                'group flex h-8 items-center gap-2.5 rounded-[4px] px-2 text-[12px]',
                selection.includes(w.id) ? 'bg-raised text-fg' : 'text-fg-2 hover:bg-hover',
              )}
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                onClick={() => {
                  s.focusWidget(w.id)
                  onDone()
                }}
              >
                <Icon size={13} className="shrink-0 text-muted" />
                <span className="truncate">{w.name}</span>
              </button>
              <button
                aria-label={w.locked ? 'Unlock' : 'Lock'}
                onClick={() => s.toggleLock([w.id])}
                className={cn('grid size-5 place-items-center rounded hover:bg-line', w.locked ? 'text-fg-2' : 'text-faint opacity-0 group-hover:opacity-100')}
              >
                <Lock size={11} />
              </button>
            </div>
          )
        })}
        {!widgets.length && <div className="px-2 py-4 text-center text-[12px] text-faint">Nothing here yet</div>}
      </div>
    </div>
  )
}

export default function Toolbar() {
  const tool = useStore((s) => s.tool)
  const space = useStore((s) => s.spaceHeld)
  const modal = useStore((s) => s.modal)
  const layersRef = useRef<HTMLButtonElement>(null)
  const [layers, setLayers] = useState(false)
  const s = useStore.getState()
  const current = space ? 'hand' : tool

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 z-40 flex justify-center">
      <div className="pointer-events-auto flex h-11 items-center gap-1 rounded-full border border-line-strong bg-surface/95 px-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.45)] backdrop-blur-md">
        {TOOLS.map((t, i) => (
          <div key={t.id} className="flex items-center">
            {i === 2 && <div className="mx-1 h-4 w-px bg-line" />}
            <Tooltip label={t.label} hint={t.key} side="top">
              <button
                aria-label={t.label}
                aria-pressed={current === t.id}
                onClick={() => (t.id === 'image' ? placeImage() : s.setTool(t.id))}
                className={cn(
                  'relative grid size-8 place-items-center rounded-full transition-colors duration-150',
                  current === t.id ? 'bg-raised text-fg' : 'text-muted hover:bg-hover/70 hover:text-fg',
                )}
              >
                {t.icon}
                <span
                  className={cn(
                    'absolute bottom-[2px] left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-coral transition-all duration-200',
                    current === t.id ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
                  )}
                />
              </button>
            </Tooltip>
          </div>
        ))}
        <div className="mx-1 h-4 w-px bg-line" />
        <Tooltip label="Widgets on canvas" hint="L" side="top">
          <button
            ref={layersRef}
            aria-label="Widgets on canvas"
            onClick={() => setLayers(!layers)}
            className={cn(
              'grid size-8 place-items-center rounded-full transition-colors',
              layers ? 'bg-raised text-fg' : 'text-muted hover:bg-hover/70 hover:text-fg',
            )}
          >
            <LayoutGrid size={15} />
          </button>
        </Tooltip>
        <Popover anchor={layersRef} open={layers} onClose={() => setLayers(false)} placement="top">
          <Layers onDone={() => setLayers(false)} />
        </Popover>
        <Tooltip label="Widget library" hint="W" side="top">
          <button
            aria-label="Open widget library"
            onClick={() => s.setModal('library')}
            className={cn(
              'ml-0.5 flex h-8 items-center gap-1.5 rounded-full pl-2.5 pr-3 text-[12px] font-medium transition-all',
              modal === 'library' ? 'bg-coral text-[#1a1210]' : 'bg-coral/90 text-[#1a1210] hover:bg-coral',
            )}
          >
            <Plus size={14} strokeWidth={2.25} />
            Add
            <Kbd className="!text-[#1a1210]/60">W</Kbd>
          </button>
        </Tooltip>
      </div>
    </div>
  )
}
