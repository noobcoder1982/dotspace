import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Redo2, Search, Undo2, X } from 'lucide-react'
import { useStore, active, activeViewport } from '../store'
import { MenuItem, MenuLabel, MenuSep, MOD, Popover, Logo } from './ui'
import { WS_ICONS, WorkspaceMenu } from './workspace'
import { useNow, useOutside } from '../lib/hooks'
import { cn, relTime } from '../lib/util'

function SyncStatus() {
  const status = useStore((s) => s.saveStatus)
  const last = useStore((s) => s.lastSaved)
  useNow(15_000)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (status !== 'saved' || !last) return
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 900)
    return () => clearTimeout(t)
  }, [status, last])
  return (
    <div
      title="Layouts are saved locally in IndexedDB"
      className="tnum flex h-8 w-[166px] items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border border-line bg-surface/90 px-2.5 font-mono text-[10.5px] text-muted backdrop-blur"
    >
      <span className="relative grid size-2 shrink-0 place-items-center">
        <span
          className={cn(
            'size-1.5 rounded-full transition-colors duration-300',
            status === 'saving' ? 'animate-pulse bg-warn' : flash ? 'bg-ok shadow-[0_0_0_3px_rgba(121,185,140,0.2)]' : 'bg-ok/70',
          )}
        />
      </span>
      <span className="truncate">{status === 'saving' ? 'Saving…' : last ? `Saved · ${relTime(last)}` : 'Saved locally'}</span>
    </div>
  )
}

function ZoomControl() {
  const zoom = useStore((s) => activeViewport(s).zoom)
  const settings = useStore((s) => s.settings)
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const s = useStore.getState()
  const run = (fn: () => void) => () => {
    fn()
    setOpen(false)
  }
  return (
    <>
      <button
        ref={ref}
        onClick={() => setOpen(!open)}
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-[6px] border bg-surface/90 pl-2.5 pr-2 font-mono text-[11px] text-fg-2 backdrop-blur transition-colors hover:text-fg',
          open ? 'border-line-strong' : 'border-line',
        )}
      >
        <span className="tnum w-9 text-right">{Math.round(zoom * 100)}%</span>
        <ChevronDown size={12} className="text-muted" />
      </button>
      <Popover anchor={ref} open={open} onClose={() => setOpen(false)} placement="bottom-end" className="w-[220px]">
        <MenuItem hint={`${MOD}+`} onClick={() => s.zoomBy(1.12)}>
          Zoom in
        </MenuItem>
        <MenuItem hint={`${MOD}−`} onClick={() => s.zoomBy(1 / 1.12)}>
          Zoom out
        </MenuItem>
        <MenuItem hint="⇧1" onClick={run(() => s.zoomToFit())}>
          Zoom to fit
        </MenuItem>
        <MenuItem hint="⇧2" onClick={run(() => s.selection.length && s.zoomToFit(s.selection))} disabled={!s.selection.length}>
          Zoom to selection
        </MenuItem>
        <MenuSep />
        <div className="flex gap-1 p-1">
          {[0.5, 1, 2].map((z) => (
            <button
              key={z}
              onClick={() => s.zoomTo(z)}
              className={cn(
                'h-7 flex-1 rounded-[4px] border font-mono text-[10.5px] transition-colors',
                Math.abs(zoom - z) < 0.001 ? 'border-coral/60 text-fg' : 'border-line text-muted hover:text-fg',
              )}
            >
              {z * 100}%
            </button>
          ))}
        </div>
        <MenuSep />
        <MenuLabel>Canvas</MenuLabel>
        <MenuItem checked={settings.snap} onClick={() => s.setSettings({ snap: !settings.snap })}>
          Snap to grid
        </MenuItem>
        <MenuItem checked={settings.guides} onClick={() => s.setSettings({ guides: !settings.guides })}>
          Alignment guides
        </MenuItem>
      </Popover>
    </>
  )
}

function GoogleSearch() {
  const [q, setQ] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)

  useOutside(wrapRef, () => setOpen(false), open)

  useEffect(() => {
    const trimmed = q.trim()
    if (!trimmed || /^https?:\/\//i.test(trimmed)) {
      setSuggestions([])
      setActiveIdx(-1)
      return
    }
    const ctrl = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(trimmed)}`,
          { signal: ctrl.signal },
        )
        if (!res.ok) return
        const data = (await res.json()) as [string, string[]]
        const list = Array.isArray(data?.[1]) ? data[1].slice(0, 6) : []
        setSuggestions(list)
        setActiveIdx(-1)
      } catch {
        // Ignore abort / offline
      }
    }, 140)
    return () => {
      window.clearTimeout(timer)
      ctrl.abort()
    }
  }, [q])

  const navigate = (raw: string) => {
    const query = raw.trim()
    if (!query) return
    const url = /^https?:\/\//i.test(query)
      ? query
      : /^[a-z0-9-]+(\.[a-z]{2,})(\/.*)?$/i.test(query)
        ? `https://${query}`
        : `https://www.google.com/search?q=${encodeURIComponent(query)}`
    window.location.assign(url)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const picked = activeIdx >= 0 && suggestions[activeIdx] ? suggestions[activeIdx] : q
    navigate(picked)
  }

  const showList = open && suggestions.length > 0 && q.trim().length > 0

  return (
    <div ref={wrapRef} className="pointer-events-auto relative w-[min(480px,42vw)]">
      <form
        onSubmit={submit}
        className={cn(
          'flex h-10 w-full items-center gap-2.5 rounded-[7px] border bg-surface/90 px-3.5 backdrop-blur transition-colors',
          showList ? 'border-line-strong' : 'border-line focus-within:border-line-strong',
        )}
      >
        <Search size={14} className="shrink-0 text-muted" />
        <input
          type="search"
          value={q}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (!showList) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActiveIdx((i) => (i + 1) % suggestions.length)
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
            } else if (e.key === 'Escape') {
              setOpen(false)
              setActiveIdx(-1)
            }
          }}
          placeholder="Search Google…"
          aria-label="Search Google"
          aria-expanded={showList}
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ('')
              setSuggestions([])
              setOpen(false)
            }}
            className="grid size-5 shrink-0 place-items-center rounded text-faint hover:text-fg"
          >
            <X size={13} />
          </button>
        )}
      </form>

      {showList && (
        <div
          role="listbox"
          className="animate-pop absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-[7px] border border-line-strong bg-surface/95 py-1 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          {suggestions.map((item, i) => (
            <button
              key={item}
              type="button"
              role="option"
              aria-selected={i === activeIdx}
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => navigate(item)}
              className={cn(
                'flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] transition-colors',
                i === activeIdx ? 'bg-raised text-fg' : 'text-fg-2 hover:bg-surface hover:text-fg',
              )}
            >
              <Search size={12} className="shrink-0 text-faint" />
              <span className="truncate">{item}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function TopBar() {
  const ws = useStore(active)
  const canUndo = useStore((s) => !!s.history[s.activeId]?.past.length)
  const canRedo = useStore((s) => !!s.history[s.activeId]?.future.length)
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const Icon = WS_ICONS[ws.icon]
  const s = useStore.getState()

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3">
      <div className="pointer-events-auto flex shrink-0 items-center gap-3">
        <div
          className={cn(
            'flex h-9 shrink-0 items-center rounded-[6px] border bg-surface/90 backdrop-blur transition-colors',
            open ? 'border-line-strong' : 'border-line',
          )}
        >
          <div className="grid h-full w-9 place-items-center border-r border-line">
            <Icon size={14} className="text-coral" />
          </div>
          {editing ? (
            <input
              autoFocus
              defaultValue={ws.name}
              onFocus={(e) => e.target.select()}
              onBlur={(e) => {
                s.renameWorkspace(ws.id, e.target.value)
                setEditing(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') setEditing(false)
              }}
              className="mx-2 h-6 w-40 rounded-[3px] bg-raised px-1.5 text-[13px] font-medium text-fg outline-none ring-1 ring-coral"
            />
          ) : (
            <button
              ref={ref}
              onClick={() => setOpen(!open)}
              onDoubleClick={() => {
                setOpen(false)
                setEditing(true)
              }}
              title="Double-click to rename"
              className="flex h-full items-center gap-2 whitespace-nowrap pl-3 pr-2.5 text-[13px] font-medium tracking-tight text-fg"
            >
              {ws.name}
              <ChevronDown size={13} className={cn('text-muted transition-transform', open && 'rotate-180')} />
            </button>
          )}
        </div>
        <Popover anchor={ref} open={open} onClose={() => setOpen(false)}>
          <WorkspaceMenu
            onDone={() => setOpen(false)}
            onRename={() => {
              setOpen(false)
              setEditing(true)
            }}
          />
        </Popover>
        <div className="group/brand hidden h-9 cursor-default items-center gap-2 rounded-[6px] border border-line bg-surface/90 px-3 backdrop-blur transition-colors hover:border-line-strong md:flex">
          <Logo size={15} animate />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-2 transition-colors group-hover/brand:text-fg">
            D
            <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.22,1.25,0.36,1)] group-hover/brand:rotate-180">
              O
            </span>
            T
            <span className="inline-block transition-[letter-spacing,transform] duration-300 group-hover/brand:tracking-[0.26em]">
              SPACE
            </span>
          </span>
        </div>
      </div>

      <GoogleSearch />

      <div className="pointer-events-auto flex shrink-0 items-center gap-2">
        <div className="flex h-8 items-center rounded-[6px] border border-line bg-surface/90 backdrop-blur">
          <button
            aria-label="Undo"
            title={`Undo  ${MOD}Z`}
            disabled={!canUndo}
            onClick={() => s.undo()}
            className="grid h-full w-8 place-items-center text-muted transition-colors hover:text-fg disabled:opacity-30"
          >
            <Undo2 size={14} />
          </button>
          <button
            aria-label="Redo"
            title={`Redo  ${MOD}⇧Z`}
            disabled={!canRedo}
            onClick={() => s.redo()}
            className="grid h-full w-8 place-items-center border-l border-line text-muted transition-colors hover:text-fg disabled:opacity-30"
          >
            <Redo2 size={14} />
          </button>
        </div>
        <SyncStatus />
        <ZoomControl />
      </div>
    </div>
  )
}
