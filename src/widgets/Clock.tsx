import { memo } from 'react'
import type { WidgetProps } from './types'
import { useNow } from '../lib/hooks'
import { pad } from '../lib/util'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function greetingFor(hour: number) {
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Good night'
}

function Clock({ data, width, height }: WidgetProps) {
  const now = useNow(1000)
  const h24 = !!data.h24
  const hours = now.getHours()
  const mins = now.getMinutes()
  const secs = now.getSeconds()
  const display = h24 ? pad(hours) : String(hours % 12 || 12)
  const big = width >= 300 || height >= 240
  const size = big
    ? Math.round(Math.min(200, Math.max(48, Math.min(width * 0.25, (height - 132) * 0.62))))
    : Math.round(Math.min(72, Math.max(40, width * 0.22)))
  const subSize = Math.max(11, Math.round(size * 0.13))
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()?.replace('_', ' ')
  const dayPct = Math.round(((hours * 3600 + mins * 60 + secs) / 86400) * 100)

  return (
    <div className="flex h-full flex-col justify-between">
      {big && (
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          <span>{greetingFor(hours)}</span>
          <span className="tnum text-faint">{dayPct}% of day</span>
        </div>
      )}

      <div className={big ? 'flex flex-1 items-center justify-center' : undefined}>
        <div className="flex items-start gap-2">
          <div className="tnum font-light leading-[0.9] tracking-[-0.04em] text-fg" style={{ fontSize: size }}>
            {display}
            <span className={secs % 2 === 0 ? 'text-faint transition-opacity duration-300' : 'text-faint/45 transition-opacity duration-300'}>
              :
            </span>
            {pad(mins)}
          </div>
          <div className="mt-1 flex flex-col gap-1 font-mono leading-none" style={{ fontSize: subSize }}>
            {!h24 && <span className="text-coral">{hours >= 12 ? 'PM' : 'AM'}</span>}
            {data.seconds && <span className="tnum text-muted">{pad(secs)}</span>}
          </div>
        </div>
      </div>

      <div className="border-t border-line pt-2.5">
        {big && (
          <div className="mb-2 h-[2px] w-full overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-coral/70 transition-[width] duration-1000" style={{ width: `${dayPct}%` }} />
          </div>
        )}
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[13px] font-medium text-fg">{DAYS[now.getDay()]}</div>
            <div className="tnum mt-0.5 font-mono text-[11px] text-muted">
              {pad(now.getDate())} {MONTHS[now.getMonth()]} {now.getFullYear()}
            </div>
          </div>
          <div className="label text-right !text-faint">{tz}</div>
        </div>
      </div>
    </div>
  )
}
export default memo(Clock)
