import { useMemo, useState } from 'react'
import { CornerDownLeft, Plus, Search } from 'lucide-react'
import { useStore } from '../store'
import { LIBRARY_TYPES, META } from '../widgets/meta'
import { WS_ICONS } from './workspace'
import { Modal } from './ui'
import { cn } from '../lib/util'

interface Result {
  key: string
  label: string
  meta: string
  icon: React.ReactNode
  run: () => void
}

export default function SearchModal() {
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const workspaces = useStore((s) => s.workspaces)
  const order = useStore((s) => s.order)
  const s = useStore.getState()
  const close = () => s.setModal(null)

  const results = useMemo<Result[]>(() => {
    const n = q.trim().toLowerCase()
    const out: Result[] = []
    for (const id of order) {
      const ws = workspaces[id]
      const Icon = WS_ICONS[ws.icon]
      if (!n || ws.name.toLowerCase().includes(n))
        out.push({ key: 'ws' + id, label: ws.name, meta: 'Workspace', icon: <Icon size={14} />, run: () => s.switchWorkspace(id) })
    }
    for (const id of order) {
      const ws = workspaces[id]
      for (const w of ws.widgets) {
        const text = `${w.name} ${w.type} ${w.data.text ?? ''} ${w.data.group ?? ''}`.toLowerCase()
        if (n && !text.includes(n)) continue
        const Icon = META[w.type].icon
        out.push({
          key: w.id,
          label: w.name,
          meta: ws.name,
          icon: <Icon size={14} />,
          run: () => {
            s.switchWorkspace(id)
            requestAnimationFrame(() => useStore.getState().focusWidget(w.id))
          },
        })
      }
    }
    if (n)
      for (const t of LIBRARY_TYPES)
        if (META[t].name.toLowerCase().includes(n))
          out.push({ key: 'add' + t, label: `Add ${META[t].name}`, meta: 'Action', icon: <Plus size={14} />, run: () => s.addWidget(t) })
    return out.slice(0, 40)
  }, [q, workspaces, order])

  const pick = (r?: Result) => {
    if (!r) return
    close()
    r.run()
  }

  return (
    <Modal onClose={close} label="Search" className="mt-[-18vh] w-[min(560px,92vw)]">
      <div className="flex h-12 items-center gap-3 border-b border-line px-4">
        <Search size={15} className="text-muted" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setIdx(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIdx((i) => Math.min(results.length - 1, i + 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIdx((i) => Math.max(0, i - 1))
            }
            if (e.key === 'Enter') pick(results[idx])
          }}
          placeholder="Search workspaces, widgets and notes…"
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
        />
        <span className="rounded border border-line px-1.5 font-mono text-[10px] text-faint">esc</span>
      </div>
      <div className="scroll-thin max-h-[360px] overflow-y-auto p-1.5">
        {results.map((r, i) => (
          <button
            key={r.key}
            onMouseEnter={() => setIdx(i)}
            onClick={() => pick(r)}
            className={cn('flex h-9 w-full items-center gap-3 rounded-[4px] px-2.5 text-left text-[13px]', i === idx ? 'bg-raised text-fg' : 'text-fg-2')}
          >
            <span className="text-muted">{r.icon}</span>
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            <span className="font-mono text-[10.5px] text-faint">{r.meta}</span>
            {i === idx && <CornerDownLeft size={12} className="text-faint" />}
          </button>
        ))}
        {!results.length && <div className="py-10 text-center text-[12.5px] text-faint">No results</div>}
      </div>
    </Modal>
  )
}
