import { useState } from 'react'
import { Briefcase, Code2, Folder, GraduationCap, Pencil, Plus, Trash2, User, type LucideIcon } from 'lucide-react'
import { useStore } from '../store'
import type { WorkspaceIcon } from '../types'
import { MenuItem, MenuLabel, MenuSep } from './ui'
import { cn } from '../lib/util'

export const WS_ICONS: Record<WorkspaceIcon, LucideIcon> = {
  code: Code2,
  user: User,
  briefcase: Briefcase,
  study: GraduationCap,
  folder: Folder,
}

export function WorkspaceMenu({ onDone, onRename }: { onDone: () => void; onRename?: () => void }) {
  const order = useStore((s) => s.order)
  const workspaces = useStore((s) => s.workspaces)
  const activeId = useStore((s) => s.activeId)
  const s = useStore.getState()
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="w-[248px]">
      <MenuLabel>Workspaces</MenuLabel>
      {order.map((id, i) => {
        const w = workspaces[id]
        const Icon = WS_ICONS[w.icon]
        const on = id === activeId
        return (
          <button
            key={id}
            onClick={() => {
              s.switchWorkspace(id)
              onDone()
            }}
            className={cn(
              'flex h-9 w-full items-center gap-2.5 rounded-[4px] px-2 text-left text-[12.5px] transition-colors',
              on ? 'bg-raised text-fg' : 'text-fg-2 hover:bg-hover hover:text-fg',
            )}
          >
            <Icon size={14} className={on ? 'text-coral' : 'text-muted'} />
            <span className="min-w-0 flex-1 truncate">{w.name}</span>
            <span className="tnum font-mono text-[10px] text-faint">{w.widgets.length}</span>
            {i < 9 && <span className="w-7 text-right font-mono text-[10px] text-faint">⌥{i + 1}</span>}
          </button>
        )
      })}
      <MenuSep />
      <MenuItem
        icon={<Plus size={13} />}
        onClick={() => {
          s.createWorkspace()
          onDone()
        }}
      >
        New workspace
      </MenuItem>
      {onRename && (
        <MenuItem icon={<Pencil size={13} />} onClick={onRename}>
          Rename current
        </MenuItem>
      )}
      {order.length > 1 && (
        <MenuItem
          icon={<Trash2 size={13} />}
          danger
          onClick={() => {
            if (!confirm) return setConfirm(true)
            s.deleteWorkspace(activeId)
            onDone()
          }}
        >
          {confirm ? 'Click again to delete' : 'Delete current'}
        </MenuItem>
      )}
    </div>
  )
}
