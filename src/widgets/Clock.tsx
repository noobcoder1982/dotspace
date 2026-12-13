import { memo } from 'react'
import type { WidgetProps } from './types'
import { useNow } from '../lib/hooks'
import { pad } from '../lib/util'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function Clock({ data, width, height }: WidgetProps) {
  const now = useNow(1000)
  const h24 = !!data.h24
  const hours = now.getHours()
  const display = h24 ? pad(hours) : String(hours % 12 || 12)
  const big = width >= 300 || height >= 240
  const size = big
    ? Math.round(Math.min(220, Math.max(48, Math.min(width * 0.26, (height - 108) * 0.65))))
    : Math.round(Math.min(76, Math.max(40, width * 0.24)))
  const subSize = Math.max(11, Math.round(size * 0.13))
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()?.replace('_', ' ')

  return (
    <div className="flex h-full flex-col justify-between">
      <div className={big ? 'flex flex-1 items-center justify-center' : undefined}>
        <div className="flex items-start gap-2">
          <div className="tnum font-light leading-[0.9] tracking-[-0.04em] text-fg" style={{ fontSize: size }}>
            {display}
            <span className="text-faint">:</span>
            {pad(now.getMinutes())}
          </div>
          <div className="mt-1 flex flex-col gap-1 font-mono leading-none" style={{ fontSize: subSize }}>
            {!h24 && <span className="text-coral">{hours >= 12 ? 'PM' : 'AM'}</span>}
            {data.seconds && <span className="tnum text-faint">{pad(now.getSeconds())}</span>}
          </div>
        </div>
      </div>
      <div className="flex items-end justify-between border-t border-line pt-3">
        <div>
          <div className="text-[13px] font-medium text-fg">{DAYS[now.getDay()]}</div>
          <div className="tnum mt-0.5 font-mono text-[11px] text-muted">
            {pad(now.getDate())} {MONTHS[now.getMonth()]} {now.getFullYear()}
          </div>
        </div>
        <div className="label text-right !text-faint">{tz}</div>
      </div>
    </div>
  )
}
export default memo(Clock)
