import { useMemo, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useStore } from '../store'
import type { WidgetType } from '../types'
import { CATEGORIES, LIBRARY_TYPES, META, type Category } from '../widgets/meta'
import { COMPONENTS } from '../widgets/registry'
import WidgetChrome from './WidgetChrome'
import { Modal } from './ui'
import { cn } from '../lib/util'

function Preview({ type }: { type: WidgetType }) {
  const meta = META[type]
  const { w, h } = meta.sizes.expanded
  const scale = Math.min(1, 300 / w, 250 / h)
  const data = useMemo(() => meta.defaultData(), [type])
  const Comp = COMPONENTS[type]
  return (
    <div className="pointer-events-none relative" style={{ width: w * scale, height: h * scale }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
        <WidgetChrome widget={{ type, name: meta.name }} index={1}>
          <Comp id="preview" data={data} width={w} height={h} update={() => {}} preview />
        </WidgetChrome>
      </div>
    </div>
  )
}

export default function Library() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category | 'All'>('All')
  const [focus, setFocus] = useState<WidgetType>('clock')
  const [added, setAdded] = useState<Partial<Record<WidgetType, number>>>({})
  const input = useRef<HTMLInputElement>(null)
  const s = useStore.getState()
  const close = () => s.setModal(null)

  const list = LIBRARY_TYPES.filter((t) => {
    const m = META[t]
    if (cat !== 'All' && m.category !== cat) return false
    const needle = q.trim().toLowerCase()
    return !needle || `${m.name} ${m.description} ${m.category}`.toLowerCase().includes(needle)
  })
  const shown = list.includes(focus) ? focus : list[0]

  const add = (t: WidgetType) => {
    s.addWidget(t)
    setAdded((a) => ({ ...a, [t]: (a[t] ?? 0) + 1 }))
  }

  return (
    <Modal onClose={close} label="Widget library" className="flex h-[min(620px,88vh)] w-[min(1040px,94vw)] flex-col">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-5">
        <span className="text-[14px] font-medium tracking-tight">Widget library</span>
        <span className="font-mono text-[10.5px] text-faint">{LIBRARY_TYPES.length} widgets</span>
        <div className="ml-auto flex h-8 w-[280px] items-center gap-2 rounded-[5px] border border-line bg-surface px-2.5 focus-within:border-line-strong">
          <Search size={13} className="text-muted" />
          <input
            ref={input}
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && shown && add(shown)}
            placeholder="Search widgets"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-faint"
          />
          <span className="font-mono text-[10px] text-faint">↵ add</span>
        </div>
        <button aria-label="Close" onClick={close} className="grid size-8 place-items-center rounded text-muted hover:bg-hover hover:text-fg">
          <X size={15} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="w-[164px] shrink-0 space-y-0.5 border-r border-line p-3">
          {(['All', ...CATEGORIES] as const).map((c) => {
            const n = c === 'All' ? LIBRARY_TYPES.length : LIBRARY_TYPES.filter((t) => META[t].category === c).length
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  'flex h-8 w-full items-center justify-between rounded-[5px] px-2.5 text-[12.5px] transition-colors',
                  cat === c ? 'bg-raised text-fg' : 'text-muted hover:bg-surface hover:text-fg',
                )}
              >
                {c}
                <span className="font-mono text-[10px] text-faint">{n}</span>
              </button>
            )
          })}
        </div>

        <div className="scroll-thin grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto p-4">
          {list.map((t) => {
            const m = META[t]
            const n = added[t]
            return (
              <div
                key={t}
                onMouseEnter={() => setFocus(t)}
                onClick={() => setFocus(t)}
                onDoubleClick={() => add(t)}
                className={cn(
                  'group relative flex cursor-default flex-col rounded-[8px] border p-3.5 transition-all',
                  m.isNew && 'border-coral/50 shadow-[0_0_20px_-6px_rgba(220,122,99,0.45)]',
                  shown === t ? 'border-line-strong bg-surface' : !m.isNew && 'border-line hover:border-line-strong/60 hover:bg-surface/60',
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div className="grid size-8 shrink-0 place-items-center rounded-[6px] border border-line bg-raised text-fg-2">
                    <m.icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1 truncate text-[13px] font-medium text-fg">{m.name}</div>
                  {m.isNew && (
                    <span className="shrink-0 animate-pulse rounded-full border border-coral/60 bg-coral/15 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-coral shadow-[0_0_10px_rgba(220,122,99,0.45)]">
                      New
                    </span>
                  )}
                  <button
                    aria-label={`Add ${m.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      add(t)
                    }}
                    className="flex h-7 shrink-0 items-center gap-1 rounded-[5px] border border-line bg-bg/40 px-2.5 text-[11px] font-medium text-fg-2 transition-colors hover:border-coral/60 hover:text-fg"
                  >
                    <Plus size={12} /> {n ? `×${n}` : 'Add'}
                  </button>
                </div>
                <div className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{m.description}</div>
                <div className="mt-3 flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-mono text-[10px] text-faint">{m.category}</span>
                </div>
              </div>
            )
          })}
          {!list.length && <div className="col-span-2 py-16 text-center text-[12.5px] text-faint">No widgets match “{q}”.</div>}
        </div>

        <div className="flex w-[336px] shrink-0 flex-col border-l border-line bg-canvas">
          {shown ? (
            <>
              <div
                className="grid flex-1 place-items-center p-5"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(241,237,230,0.1) 1px, transparent 1.5px)',
                  backgroundSize: '16px 16px',
                }}
              >
                <Preview key={shown} type={shown} />
              </div>
              <div className="border-t border-line p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium">{META[shown].name}</span>
                  <span className="font-mono text-[10px] text-faint">
                    {META[shown].sizes.expanded.w} × {META[shown].sizes.expanded.h}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] leading-snug text-muted">{META[shown].description}</p>
                <button
                  onClick={() => add(shown)}
                  className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-[5px] bg-coral text-[12.5px] font-medium text-[#1a1210] transition-colors hover:bg-[#e48670]"
                >
                  <Plus size={14} /> Add to canvas
                  {added[shown] ? <span className="font-mono text-[10.5px] opacity-60">· {added[shown]} added</span> : null}
                </button>
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center text-[12px] text-faint">No preview</div>
          )}
        </div>
      </div>
    </Modal>
  )
}
