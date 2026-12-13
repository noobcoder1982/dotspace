import { memo, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn, uid } from '../lib/util'

interface Task {
  id: string
  text: string
  done: boolean
}

function Tasks({ data, update }: WidgetProps) {
  const tasks: Task[] = data.tasks ?? []
  const [draft, setDraft] = useState('')
  const done = tasks.filter((t) => t.done).length
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const visible = data.hideDone ? tasks.filter((t) => !t.done) : tasks

  const set = (next: Task[]) => update({ tasks: next }, true)
  const add = () => {
    const text = draft.trim()
    if (!text) return
    set([...tasks, { id: uid(), text, done: false }])
    setDraft('')
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-end justify-between gap-3">
        <input
          value={data.group ?? ''}
          onChange={(e) => update({ group: e.target.value })}
          aria-label="Task group"
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium tracking-tight text-fg outline-none placeholder:text-faint"
          placeholder="Group name"
        />
        <span className="tnum shrink-0 font-mono text-[11px] text-muted">
          <span className="text-fg">{done}</span>/{tasks.length}
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-coral transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <span className="tnum w-8 text-right font-mono text-[10px] text-faint">{pct}%</span>
      </div>

      <ul data-scroll className="scroll-thin -mx-1.5 mt-3 min-h-0 flex-1 overflow-y-auto">
        {visible.map((t) => (
          <li key={t.id} className="group/t flex items-center gap-2.5 rounded-[4px] px-1.5 py-[7px] hover:bg-raised">
            <button
              role="checkbox"
              aria-checked={t.done}
              aria-label={t.text}
              onClick={() => set(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
              className={cn(
                'grid size-4 shrink-0 place-items-center rounded-[3px] border transition-colors',
                t.done ? 'border-coral bg-coral text-[#1a1210]' : 'border-line-strong hover:border-muted',
              )}
            >
              {t.done && <Check size={11} strokeWidth={3} />}
            </button>
            <span className={cn('min-w-0 flex-1 truncate text-[12.5px] transition-colors', t.done ? 'text-faint line-through decoration-faint' : 'text-fg-2')}>
              {t.text}
            </span>
            <button
              aria-label="Delete task"
              onClick={() => set(tasks.filter((x) => x.id !== t.id))}
              className="grid size-5 place-items-center rounded text-faint opacity-0 hover:bg-hover hover:text-fg group-hover/t:opacity-100"
            >
              <X size={12} />
            </button>
          </li>
        ))}
        {visible.length === 0 && <li className="py-4 text-center text-[12px] text-faint">All clear.</li>}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
        className="mt-2 flex items-center gap-2 border-t border-line pt-2.5"
      >
        <button type="submit" aria-label="Add task" className="grid size-4 place-items-center text-muted hover:text-coral">
          <Plus size={14} />
        </button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add task"
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-fg outline-none placeholder:text-faint"
        />
        {draft && <span className="font-mono text-[10px] text-faint">↵</span>}
      </form>
    </div>
  )
}
export default memo(Tasks)
