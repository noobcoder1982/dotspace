import { memo, useState } from 'react'
import type { WidgetProps } from './types'
import { useInterval } from '../lib/hooks'
import { cn } from '../lib/util'

type Status = 'operational' | 'degraded' | 'offline'
interface Site {
  domain: string
  label: string
  status: Status
  code: number
  uptime: string
  base: number
  jitter: number
}

const SITES: Site[] = [
  { domain: 'dotspace.app', label: 'Marketing site', status: 'operational', code: 200, uptime: '99.98', base: 142, jitter: 30 },
  { domain: 'api.dotspace.app', label: 'Public API', status: 'degraded', code: 200, uptime: '98.71', base: 620, jitter: 260 },
  { domain: 'sync.dotspace.app', label: 'Sync service', status: 'operational', code: 200, uptime: '99.94', base: 88, jitter: 22 },
  { domain: 'legacy-cdn.dotspace.net', label: 'Legacy CDN', status: 'offline', code: 503, uptime: '94.12', base: 0, jitter: 0 },
]

const C: Record<Status, string> = { operational: '#79b98c', degraded: '#d6a650', offline: '#d8665a' }
const N = 28

const sample = (s: Site) => (s.status === 'offline' ? 0 : Math.max(20, s.base + (Math.random() - 0.5) * 2 * s.jitter))
const seed = () => SITES.map((s) => Array.from({ length: N }, (_, i) => (s.status === 'offline' && i < N - 6 ? s.base || 180 + Math.random() * 40 : sample(s))))

function Spark({ values, color, offline }: { values: number[]; color: string; offline: boolean }) {
  const max = Math.max(...values, 1)
  const W = 88
  const H = 22
  const pts = values.map((v, i) => [(i / (N - 1)) * W, H - (v / max) * (H - 3) - 1.5])
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  return (
    <svg width={W} height={H} className="shrink-0 overflow-visible">
      <path d={`${d}L${W},${H}L0,${H}Z`} fill={color} opacity={0.08} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.2} strokeLinejoin="round" opacity={offline ? 0.5 : 0.9} />
      <circle cx={pts[N - 1][0]} cy={pts[N - 1][1]} r={2} fill={color} />
    </svg>
  )
}

function Uptime({ data, width }: WidgetProps) {
  const [series, setSeries] = useState(seed)
  useInterval(() => setSeries((sr) => sr.map((v, i) => [...v.slice(1), sample(SITES[i])])), 3000)
  const graph = data.graph !== false && width >= 420
  const ok = SITES.filter((s) => s.status === 'operational').length

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-4">
        <div className="flex items-baseline gap-1.5">
          <span className="tnum text-[22px] font-light leading-none tracking-tight text-fg">
            {ok}/{SITES.length}
          </span>
          <span className="label">operational</span>
        </div>
        <div className="ml-auto flex items-center gap-3 font-mono text-[10px] text-muted">
          {(['operational', 'degraded', 'offline'] as Status[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5 capitalize">
              <span className="size-1.5 rounded-full" style={{ background: C[s] }} />
              {s}
            </span>
          ))}
        </div>
      </div>
      <div data-scroll className="scroll-thin -mx-1 min-h-0 flex-1 overflow-y-auto">
        {SITES.map((s, i) => {
          const last = series[i][N - 1]
          return (
            <div key={s.domain} className="flex items-center gap-3 border-t border-line px-1 py-2.5 first:border-t-0">
              <span className="relative grid size-2.5 shrink-0 place-items-center">
                {s.status !== 'operational' && (
                  <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ background: C[s.status] }} />
                )}
                <span className="size-2 rounded-full" style={{ background: C[s.status] }} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[12px] text-fg">{s.domain}</div>
                <div className="truncate text-[11px] text-faint">{s.label}</div>
              </div>
              <span
                className={cn('rounded-[3px] px-1.5 py-px font-mono text-[10px] tnum', s.code >= 500 ? 'bg-bad/15 text-bad' : 'bg-raised text-fg-2')}
              >
                {s.code}
              </span>
              <span className="tnum w-14 text-right font-mono text-[11.5px] text-fg-2">{s.uptime}%</span>
              {graph && <Spark values={series[i]} color={C[s.status]} offline={s.status === 'offline'} />}
              <span className="tnum w-12 text-right font-mono text-[10.5px] text-muted">
                {s.status === 'offline' ? '—' : `${Math.round(last)}ms`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export default memo(Uptime)
