import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronDown, Ellipsis, Lock } from 'lucide-react'
import type { Widget } from '../types'
import { META } from '../widgets/meta'
import { cn } from '../lib/util'

interface Props {
  widget: Pick<Widget, 'type' | 'name' | 'locked' | 'collapsed'>
  index: number
  children: ReactNode
  selected?: boolean
  renaming?: boolean
  onRename?: (name: string | null) => void
  onMenu?: (el: HTMLElement) => void
  onCollapse?: () => void
}

export default function WidgetChrome({ widget, index, children, selected, renaming, onRename, onMenu, onCollapse }: Props) {
  const meta = META[widget.type]
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (renaming) input.current?.select()
  }, [renaming])

  return (
    <div
      className={cn(
        'relative flex size-full flex-col overflow-hidden rounded-[6px] border bg-surface transition-[border-color,box-shadow] duration-150',
        selected ? 'border-line-strong' : 'border-line',
        'shadow-[0_1px_0_0_rgba(255,255,255,0.03)_inset,0_12px_32px_-16px_rgba(0,0,0,0.7)]',
      )}
    >
      <div className="relative z-10 flex h-10 shrink-0 items-center gap-2 pl-4 pr-2">
        <span className="tnum font-mono text-[10px] text-faint">{String(index).padStart(2, '0')}</span>
        {renaming ? (
          <input
            ref={input}
            defaultValue={widget.name}
            onBlur={(e) => onRename?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onRename?.(e.currentTarget.value)
              if (e.key === 'Escape') onRename?.(null)
            }}
            className="min-w-0 flex-1 rounded-[3px] bg-raised px-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg outline-none ring-1 ring-coral"
          />
        ) : (
          <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
            {widget.name}
          </span>
        )}
        {widget.locked && <Lock size={11} className="text-faint" aria-label="Locked" />}
        {onCollapse && (
          <div className="flex items-center opacity-0 transition-opacity group-hover/w:opacity-100 group-data-[selected=true]/w:opacity-100">
            <button
              aria-label={widget.collapsed ? 'Expand' : 'Collapse'}
              onClick={onCollapse}
              className="grid size-6 place-items-center rounded text-faint hover:bg-hover hover:text-fg"
            >
              <ChevronDown size={13} className={cn('transition-transform duration-200', widget.collapsed && '-rotate-90')} />
            </button>
            <button
              aria-label="Widget options"
              onClick={(e) => onMenu?.(e.currentTarget)}
              className="grid size-6 place-items-center rounded text-faint hover:bg-hover hover:text-fg"
            >
              <Ellipsis size={14} />
            </button>
          </div>
        )}
      </div>
      {!widget.collapsed && <div className="@container min-h-0 flex-1 px-4 pb-4 pt-0.5">{children}</div>}
    </div>
  )
}
