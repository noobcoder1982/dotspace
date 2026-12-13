import { memo, useState } from 'react'
import { Check, Flame, Plus, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn, pad, uid } from '../lib/util'

interface Habit {
  id: string
  name: string
  dates: string[] // YYYY-MM-DD
}

function dateKey(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function calcStreak(dates: string[]) {
  const set = new Set(dates)
  let streak = 0
  let offset = set.has(dateKey(0)) ? 0 : -1
  while (set.has(dateKey(offset))) {
    streak++
    offset--
  }
  return streak
}

function HabitTracker({ data, width, update }: WidgetProps) {
  const today = dateKey(0)
  const habits: Habit[] = data.habits ?? [
    { id: '1', name: 'Read 20 pages', dates: [dateKey(-2), dateKey(-1), today] },
    { id: '2', name: 'Workout', dates: [dateKey(-3), dateKey(-1)] },
    { id: '3', name: 'Deep work', dates: [dateKey(-1), today] },
  ]
  const [draft, setDraft] = useState('')
  const daysToShow = width >= 340 ? 14 : 7
  const dayKeys = Array.from({ length: daysToShow }, (_, i) => dateKey(-(daysToShow - 1 - i)))
  const doneToday = habits.filter((h) => h.dates.includes(today)).length

  const toggleDay = (habitId: string, day: string) => {
    const next = habits.map((h) => {
      if (h.id !== habitId) return h
      const has = h.dates.includes(day)
      return { ...h, dates: has ? h.dates.filter((d) => d !== day) : [...h.dates, day] }
    })
    update({ habits: next }, true)
  }

  const addHabit = () => {
    const name = draft.trim()
    if (!name) return
    update({ habits: [...habits, { id: uid(), name, dates: [] }] }, true)
    setDraft('')
  }

  const removeHabit = (id: string) => {
    update({ habits: habits.filter((h) => h.id !== id) }, true)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between pb-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">Habits</span>
        <span className="tnum font-mono text-[11px] text-muted">
          <span className="text-coral">{doneToday}</span>/{habits.length} today
        </span>
      </div>

      <ul data-scroll className="scroll-thin -mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1">
        {habits.map((h) => {
          const isDone = h.dates.includes(today)
          const streak = calcStreak(h.dates)
          return (
            <li key={h.id} className="group/h rounded-md border border-line/70 bg-raised/50 p-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => toggleDay(h.id, today)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span
                    className={cn(
                      'grid size-4 shrink-0 place-items-center rounded-[3px] border transition-colors',
                      isDone ? 'border-coral bg-coral text-[#1a1210]' : 'border-line-strong hover:border-muted',
                    )}
                  >
                    {isDone && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="truncate text-[12.5px] font-medium text-fg">{h.name}</span>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="tnum flex items-center gap-0.5 font-mono text-[10.5px] text-muted">
                    <Flame size={11} className={streak > 0 ? 'text-coral' : 'text-faint'} />
                    {streak}d
                  </span>
                  <button
                    onClick={() => removeHabit(h.id)}
                    aria-label={`Delete ${h.name}`}
                    className="grid size-4 place-items-center rounded text-faint opacity-0 hover:bg-hover hover:text-fg group-hover/h:opacity-100"
                  >
                    <X size={10} />
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-1">
                {dayKeys.map((dk) => {
                  const active = h.dates.includes(dk)
                  const isToday = dk === today
                  return (
                    <button
                      key={dk}
                      onClick={() => toggleDay(h.id, dk)}
                      title={dk}
                      aria-label={`${h.name} on ${dk}`}
                      className={cn(
                        'h-2.5 flex-1 rounded-[2px] transition-colors',
                        active ? 'bg-coral' : 'bg-line hover:bg-line-strong',
                        isToday && !active && 'ring-1 ring-coral/50',
                      )}
                    />
                  )
                })}
              </div>
            </li>
          )
        })}
        {habits.length === 0 && <li className="py-6 text-center text-[12px] text-faint">Add a daily habit below.</li>}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          addHabit()
        }}
        className="mt-2 flex items-center gap-2 border-t border-line pt-2"
      >
        <button type="submit" aria-label="Add habit" className="grid size-4 place-items-center text-muted hover:text-coral">
          <Plus size={14} />
        </button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="New habit..."
          className="min-w-0 flex-1 bg-transparent text-[12px] text-fg outline-none placeholder:text-faint"
        />
      </form>
    </div>
  )
}

export default memo(HabitTracker)
