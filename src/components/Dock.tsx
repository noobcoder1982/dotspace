import { useRef, useState, type ReactNode } from 'react'
import { Activity, CalendarDays, ChevronsUpDown, Music2, Search, Settings } from 'lucide-react'
import { useStore, active } from '../store'
import type { WidgetType } from '../types'
import { GitHubIcon, Logo, MOD, Popover, Tooltip } from './ui'
import { WS_ICONS, WorkspaceMenu } from './workspace'
import { initialsOf } from './ProfileModal'
import { cn } from '../lib/util'

function DockButton({
  label,
  hint,
  active: on,
  dot,
  onClick,
  children,
  btnRef,
}: {
  label: string
  hint?: string
  active?: boolean
  dot?: boolean
  onClick?: () => void
  children: ReactNode
  btnRef?: React.Ref<HTMLButtonElement>
}) {
  return (
    <Tooltip label={label} hint={hint}>
      <button
        ref={btnRef}
        aria-label={label}
        onClick={onClick}
        className={cn(
          'relative grid size-9 place-items-center rounded-full transition-colors duration-150',
          on ? 'bg-raised text-fg' : 'text-muted hover:bg-hover/70 hover:text-fg',
        )}
      >
        {children}
        <span
          className={cn(
            'absolute -left-[7px] top-1/2 w-[3px] -translate-y-1/2 rounded-full bg-coral transition-all duration-200',
            on ? 'h-4 opacity-100' : 'h-0 opacity-0',
          )}
        />
        {dot && <span className="absolute bottom-1 right-1 size-[4px] rounded-full bg-coral" />}
      </button>
    </Tooltip>
  )
}

const Sep = () => <div className="my-1.5 h-px w-6 bg-line" />

const PINNED: { type: WidgetType; label: string; icon: ReactNode }[] = [
  { type: 'github', label: 'GitHub', icon: <GitHubIcon size={17} /> },
  { type: 'calendar', label: 'Calendar', icon: <CalendarDays size={18} /> },
  { type: 'music', label: 'Music', icon: <Music2 size={18} /> },
  { type: 'uptime', label: 'Website monitoring', icon: <Activity size={18} /> },
]

export default function Dock() {
  const order = useStore((s) => s.order)
  const workspaces = useStore((s) => s.workspaces)
  const activeId = useStore((s) => s.activeId)
  const present = useStore((s) => active(s).widgets.map((w) => w.type).join(',')).split(',')
  const modal = useStore((s) => s.modal)
  const dockStyle = useStore((s) => s.settings.dockStyle ?? 'pill')
  const profileName = useStore((s) => s.settings.profileName ?? 'Ava Chen')
  const switcher = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const s = useStore.getState()
  const isPill = dockStyle === 'pill'

  const openPinned = (type: WidgetType) => {
    const w = active(useStore.getState()).widgets.find((x) => x.type === type)
    if (w) s.focusWidget(w.id)
    else {
      const id = s.addWidget(type)
      requestAnimationFrame(() => useStore.getState().focusWidget(id))
    }
  }

  return (
    <nav
      className={cn(
        'z-40 flex flex-col items-center border-line-strong transition-all duration-200',
        isPill
          ? 'fixed left-3 top-1/2 max-h-[calc(100vh-24px)] w-[52px] -translate-y-1/2 rounded-full border bg-surface/90 py-2.5 shadow-[0_16px_42px_-12px_rgba(0,0,0,0.45)] backdrop-blur-md'
          : 'relative h-full w-[76px] shrink-0 border-r border-line bg-bg py-4',
      )}
    >
      <Tooltip label="DOTSPACE — fit canvas" hint="⇧1">
        <button aria-label="DOTSPACE home" onClick={() => s.zoomToFit()} className="grid size-9 place-items-center rounded-full hover:bg-hover/70">
          <Logo size={20} animate />
        </button>
      </Tooltip>
      <div className="mt-1.5 flex flex-col items-center gap-0.5">
        <DockButton label="Search" hint={`${MOD}K`} active={modal === 'search'} onClick={() => s.setModal('search')}>
          <Search size={17} />
        </DockButton>
        <DockButton label="Switch workspace" active={open} onClick={() => setOpen(!open)} btnRef={switcher}>
          <ChevronsUpDown size={17} />
        </DockButton>
      </div>
      <Popover anchor={switcher} open={open} onClose={() => setOpen(false)} placement="right-start">
        <WorkspaceMenu onDone={() => setOpen(false)} />
      </Popover>

      <Sep />
      <div className="scroll-thin flex min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto overflow-x-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {order.map((id, i) => {
          const w = workspaces[id]
          const Icon = WS_ICONS[w.icon]
          return (
            <DockButton key={id} label={w.name} hint={i < 9 ? `⌥${i + 1}` : undefined} active={id === activeId} onClick={() => s.switchWorkspace(id)}>
              <Icon size={17} />
            </DockButton>
          )
        })}
        <Sep />
        {PINNED.map((p) => (
          <DockButton
            key={p.type}
            label={`${p.label}${present.includes(p.type) ? '' : ' — add to canvas'}`}
            dot={present.includes(p.type)}
            onClick={() => openPinned(p.type)}
          >
            {p.icon}
          </DockButton>
        ))}
      </div>

      <Sep />
      <div className="flex flex-col items-center gap-0.5">
        <DockButton label="Settings" hint={`${MOD},`} active={modal === 'settings'} onClick={() => s.setModal('settings')}>
          <Settings size={17} />
        </DockButton>
        <Tooltip label={`${profileName} · profile`}>
          <button
            aria-label="Profile"
            onClick={() => s.setModal('profile')}
            className={cn(
              'mt-0.5 grid size-8 place-items-center rounded-full bg-raised font-mono text-[10.5px] font-medium text-violet ring-1 transition-colors',
              modal === 'profile' ? 'ring-coral' : 'ring-line hover:ring-line-strong',
            )}
          >
            {initialsOf(profileName)}
          </button>
        </Tooltip>
      </div>
    </nav>
  )
}
