import { memo, useState } from 'react'
import { Moon, Plus, Sun, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { useNow } from '../lib/hooks'
import { cn, uid } from '../lib/util'

interface CityZone {
  id: string
  city: string
  tz: string
}

const PRESET_ZONES: { city: string; tz: string }[] = [
  { city: 'New York', tz: 'America/New_York' },
  { city: 'San Francisco', tz: 'America/Los_Angeles' },
  { city: 'London', tz: 'Europe/London' },
  { city: 'Paris', tz: 'Europe/Paris' },
  { city: 'Berlin', tz: 'Europe/Berlin' },
  { city: 'Dubai', tz: 'Asia/Dubai' },
  { city: 'Mumbai', tz: 'Asia/Kolkata' },
  { city: 'Singapore', tz: 'Asia/Singapore' },
  { city: 'Tokyo', tz: 'Asia/Tokyo' },
  { city: 'Sydney', tz: 'Australia/Sydney' },
  { city: 'Toronto', tz: 'America/Toronto' },
  { city: 'São Paulo', tz: 'America/Sao_Paulo' },
  { city: 'Seoul', tz: 'Asia/Seoul' },
  { city: 'UTC', tz: 'UTC' },
]

function formatZone(now: Date, tz: string, h24: boolean) {
  const timeFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: !h24,
  })
  const hour24 = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      hour12: false,
    }).format(now),
  )
  const dayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'short',
  }).format(now)
  return { time: timeFmt.format(now), isDay: hour24 >= 6 && hour24 < 19, dayStr }
}

function WorldClock({ data, width, update }: WidgetProps) {
  const now = useNow(15000)
  const h24 = !!data.h24
  const zones: CityZone[] = data.zones ?? [
    { id: '1', city: 'New York', tz: 'America/New_York' },
    { id: '2', city: 'London', tz: 'Europe/London' },
    { id: '3', city: 'Tokyo', tz: 'Asia/Tokyo' },
  ]
  const [adding, setAdding] = useState(false)

  const twoCol = width >= 360

  const addZone = (city: string, tz: string) => {
    update({ zones: [...zones, { id: uid(), city, tz }] }, true)
    setAdding(false)
  }

  const removeZone = (id: string) => {
    update({ zones: zones.filter((z) => z.id !== id) }, true)
  }

  const available = PRESET_ZONES.filter((p) => !zones.some((z) => z.tz === p.tz))

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 pb-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
          World Clock
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => update({ h24: !h24 }, true)}
            className="rounded px-1.5 py-0.5 font-mono text-[10px] text-faint hover:bg-raised hover:text-fg"
          >
            {h24 ? '24H' : '12H'}
          </button>
          {available.length > 0 && (
            <button
              onClick={() => setAdding((v) => !v)}
              aria-label="Add timezone"
              className="grid size-6 place-items-center rounded text-muted hover:bg-raised hover:text-coral"
            >
              <Plus size={13} />
            </button>
          )}
        </div>
      </div>

      {adding && (
        <div data-scroll className="scroll-thin mb-2 max-h-28 overflow-y-auto rounded-md border border-line bg-raised p-1">
          {available.map((p) => (
            <button
              key={p.tz}
              onClick={() => addZone(p.city, p.tz)}
              className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-[12px] text-fg-2 hover:bg-hover hover:text-fg"
            >
              <span>{p.city}</span>
              <span className="font-mono text-[10px] text-faint">{p.tz.split('/')[0]}</span>
            </button>
          ))}
        </div>
      )}

      <div
        data-scroll
        className={cn(
          'scroll-thin -mx-1 min-h-0 flex-1 overflow-y-auto px-1',
          twoCol ? 'grid grid-cols-2 content-start gap-2' : 'flex flex-col gap-1.5',
        )}
      >
        {zones.map((z) => {
          const { time, isDay, dayStr } = formatZone(now, z.tz, h24)
          return (
            <div
              key={z.id}
              className="group/z flex items-center justify-between gap-2 rounded-md border border-line/70 bg-raised/50 px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isDay ? <Sun size={11} className="shrink-0 text-coral" /> : <Moon size={11} className="shrink-0 text-muted" />}
                  <span className="truncate text-[12.5px] font-medium text-fg">{z.city}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-faint">{dayStr}</div>
              </div>
              <div className="flex items-center gap-1">
                <span className="tnum font-mono text-[13px] font-medium text-fg">{time}</span>
                {zones.length > 1 && (
                  <button
                    onClick={() => removeZone(z.id)}
                    aria-label={`Remove ${z.city}`}
                    className="grid size-4 place-items-center rounded text-faint opacity-0 hover:bg-hover hover:text-fg group-hover/z:opacity-100"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default memo(WorldClock)
