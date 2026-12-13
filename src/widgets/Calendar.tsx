import { memo, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn, isoDate } from '../lib/util'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const tone: Record<string, string> = { coral: 'bg-coral', violet: 'bg-violet', muted: 'bg-muted' }

interface Ev {
  id: string
  title: string
  date: string
  time: string
  tone: string
  place: string
}

function Calendar({ data, width, update }: WidgetProps) {
  const today = new Date()
  const todayIso = isoDate(today)
  const offset: number = data.offset ?? 0
  const monday = data.mondayStart !== false
  const view = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const [picked, setPicked] = useState<string | null>(null)
  const events: Ev[] = data.events ?? []
  const byDay = useMemo(() => {
    const m = new Map<string, Ev[]>()
    for (const e of events) m.set(e.date, [...(m.get(e.date) ?? []), e])
    return m
  }, [events])

  const cells = useMemo(() => {
    const first = view.getDay()
    const lead = monday ? (first + 6) % 7 : first
    const start = new Date(view.getFullYear(), view.getMonth(), 1 - lead)
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [view.getFullYear(), view.getMonth(), monday])

  const heads = monday ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const wide = width >= 480
  const from = picked ?? todayIso
  const upcoming = events.filter((e) => e.date >= from).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  const setOffset = (o: number) => update({ offset: o })

  return (
    <div className="flex h-full gap-5">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-medium tracking-tight text-fg">{MONTHS[view.getMonth()]}</span>
            <span className="tnum font-mono text-[11px] text-muted">{view.getFullYear()}</span>
          </div>
          <div className="flex items-center gap-0.5">
            {offset !== 0 && (
              <button
                onClick={() => setOffset(0)}
                className="mr-1 rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted hover:bg-hover hover:text-fg"
              >
                Today
              </button>
            )}
            <button aria-label="Previous month" onClick={() => setOffset(offset - 1)} className="grid size-6 place-items-center rounded text-muted hover:bg-hover hover:text-fg">
              <ChevronLeft size={14} />
            </button>
            <button aria-label="Next month" onClick={() => setOffset(offset + 1)} className="grid size-6 place-items-center rounded text-muted hover:bg-hover hover:text-fg">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 pb-1.5">
          {heads.map((d, i) => (
            <div key={i} className="text-center font-mono text-[10px] text-faint">
              {d}
            </div>
          ))}
        </div>
        <div className="grid flex-1 grid-cols-7 grid-rows-6">
          {cells.map((d) => {
            const iso = isoDate(d)
            const inMonth = d.getMonth() === view.getMonth()
            const isToday = iso === todayIso
            const evs = byDay.get(iso)
            return (
              <button
                key={iso}
                onClick={() => setPicked(picked === iso ? null : iso)}
                className={cn(
                  'relative mx-auto grid aspect-square h-full max-h-8 place-items-center rounded-[4px] font-mono text-[11.5px] tnum transition-colors',
                  isToday ? 'bg-coral text-[#1a1210] font-medium' : inMonth ? 'text-fg-2 hover:bg-hover' : 'text-faint/70 hover:bg-hover',
                  picked === iso && !isToday && 'ring-1 ring-line-strong bg-raised text-fg',
                )}
              >
                {d.getDate()}
                {evs && (
                  <span className="absolute bottom-[3px] flex gap-[2px]">
                    {evs.slice(0, 3).map((e) => (
                      <span key={e.id} className={cn('size-[3px] rounded-full', isToday ? 'bg-[#1a1210]' : tone[e.tone])} />
                    ))}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      {wide && (
        <div className="flex w-[44%] min-w-0 flex-col border-l border-line pl-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="label">{picked ? 'From ' + picked.slice(5).replace('-', '/') : 'Upcoming'}</span>
            <span className="tnum font-mono text-[10px] text-faint">{upcoming.length}</span>
          </div>
          <div data-scroll className="scroll-thin -mr-2 flex-1 space-y-1 overflow-y-auto pr-2">
            {upcoming.length === 0 && <div className="pt-6 text-center text-[12px] text-faint">Nothing scheduled</div>}
            {upcoming.map((e) => {
              const d = new Date(e.date + 'T00:00')
              const diff = Math.round((d.getTime() - new Date(todayIso + 'T00:00').getTime()) / 864e5)
              return (
                <div key={e.id} className="group flex gap-3 rounded-[4px] px-2 py-2 hover:bg-raised">
                  <span className={cn('mt-1 w-[2px] shrink-0 self-stretch rounded-full', tone[e.tone])} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-fg">{e.title}</div>
                    <div className="mt-0.5 truncate font-mono text-[10.5px] text-muted">
                      {e.time} · {e.place}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[10px] leading-tight text-faint">
                    <div className="text-fg-2">{d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</div>
                    <div>{diff === 0 ? 'today' : diff === 1 ? 'tmrw' : `in ${diff}d`}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
export default memo(Calendar)
