import { memo, useState } from 'react'
import { Calendar, Plus, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { useNow } from '../lib/hooks'
import { cn, daysFromNow, pad, uid } from '../lib/util'

interface CountdownEvent {
  id: string
  title: string
  date: string // YYYY-MM-DD
}

function diffParts(now: Date, isoDate: string) {
  const target = new Date(isoDate + 'T00:00:00').getTime()
  const diff = target - now.getTime()
  const past = diff < 0
  const abs = Math.abs(diff)
  const days = Math.floor(abs / 86400000)
  const hours = Math.floor((abs % 86400000) / 3600000)
  const mins = Math.floor((abs % 3600000) / 60000)
  const secs = Math.floor((abs % 60000) / 1000)
  return { days, hours, mins, secs, past, isToday: !past && days === 0 && hours < 24 }
}

function Countdown({ data, width, height, update }: WidgetProps) {
  const now = useNow(1000)
  const events: CountdownEvent[] = data.events ?? [
    { id: '1', title: 'Launch Day', date: daysFromNow(14) },
    { id: '2', title: 'New Year', date: `${new Date().getFullYear() + 1}-01-01` },
  ]
  const activeId: string = data.activeId ?? events[0]?.id ?? ''
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(daysFromNow(7))

  const active = events.find((e) => e.id === activeId) ?? events[0]
  const expanded = width >= 280 && height >= 240

  const addEvent = () => {
    const t = title.trim()
    if (!t || !date) return
    const next = { id: uid(), title: t, date }
    update({ events: [...events, next], activeId: next.id }, true)
    setTitle('')
    setAdding(false)
  }

  const removeEvent = (id: string) => {
    const next = events.filter((e) => e.id !== id)
    update({ events: next, activeId: next[0]?.id ?? '' }, true)
  }

  const parts = active ? diffParts(now, active.date) : null

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
          {active ? active.title : 'Countdown'}
        </span>
        <button
          onClick={() => setAdding((v) => !v)}
          aria-label="Add countdown"
          className="grid size-6 shrink-0 place-items-center rounded text-muted hover:bg-raised hover:text-coral"
        >
          <Plus size={13} />
        </button>
      </div>

      {adding && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addEvent()
          }}
          className="my-1.5 space-y-1.5 rounded-md border border-line bg-raised p-2"
        >
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event name"
            className="w-full bg-transparent text-[12px] text-fg outline-none placeholder:text-faint"
          />
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-w-0 flex-1 rounded bg-hover px-1.5 py-1 font-mono text-[11px] text-fg outline-none"
            />
            <button type="submit" className="rounded bg-coral px-2.5 py-1 text-[11px] font-medium text-[#1a1210]">
              Add
            </button>
          </div>
        </form>
      )}

      {parts && active ? (
        <div className="my-auto py-1">
          <div className="flex items-baseline gap-2">
            <span className="tnum text-[42px] font-light leading-none tracking-[-0.04em] text-fg">
              {parts.days}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-coral">
              {parts.past ? 'days ago' : parts.days === 1 ? 'day left' : 'days left'}
            </span>
          </div>
          <div className="tnum mt-2 flex items-center gap-2 font-mono text-[12px] text-muted">
            <span>{pad(parts.hours)}h</span>
            <span className="text-faint">:</span>
            <span>{pad(parts.mins)}m</span>
            <span className="text-faint">:</span>
            <span>{pad(parts.secs)}s</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-faint">
            <Calendar size={10} />
            <span>{active.date}</span>
          </div>
        </div>
      ) : (
        <div className="my-auto text-center text-[12px] text-faint">No events yet.</div>
      )}

      {expanded && events.length > 0 && (
        <ul data-scroll className="scroll-thin -mx-1 mt-2 max-h-24 space-y-1 overflow-y-auto border-t border-line px-1 pt-2">
          {events.map((ev) => {
            const d = diffParts(now, ev.date)
            const isSel = ev.id === active?.id
            return (
              <li
                key={ev.id}
                className={cn(
                  'group/c flex items-center justify-between gap-2 rounded px-1.5 py-1 text-[11.5px]',
                  isSel ? 'bg-raised text-fg' : 'text-muted hover:bg-raised/60',
                )}
              >
                <button
                  onClick={() => update({ activeId: ev.id }, false)}
                  className="min-w-0 flex-1 truncate text-left"
                >
                  {ev.title}
                </button>
                <span className="tnum shrink-0 font-mono text-[10.5px] text-faint">
                  {d.past ? `-${d.days}d` : `${d.days}d`}
                </span>
                {events.length > 1 && (
                  <button
                    onClick={() => removeEvent(ev.id)}
                    aria-label={`Delete ${ev.title}`}
                    className="grid size-4 place-items-center rounded text-faint opacity-0 hover:text-fg group-hover/c:opacity-100"
                  >
                    <X size={10} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default memo(Countdown)
