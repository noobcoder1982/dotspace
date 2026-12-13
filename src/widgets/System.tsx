import { memo, useState } from 'react'
import type { WidgetProps } from './types'
import { useInterval } from '../lib/hooks'

const walk = (v: number, lo: number, hi: number, step: number) => Math.min(hi, Math.max(lo, v + (Math.random() - 0.5) * step))

function System({ data }: WidgetProps) {
  const [m, setM] = useState({ cpu: 34, ram: 61, gpu: 22 })
  useInterval(
    () => setM((p) => ({ cpu: walk(p.cpu, 6, 92, 18), ram: walk(p.ram, 48, 78, 4), gpu: walk(p.gpu, 4, 70, 14) })),
    Number(data.rate ?? 1500),
  )
  const rows: [string, number, string, string][] = [
    ['CPU', m.cpu, '#dc7a63', '8 cores'],
    ['RAM', m.ram, '#8e86c8', `${((m.ram / 100) * 16).toFixed(1)} / 16 GB`],
    ['GPU', m.gpu, '#c9c5be', 'integrated'],
  ]
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 flex-col justify-center gap-3.5">
        {rows.map(([k, v, c, sub]) => (
          <div key={k}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-mono text-[11px] text-fg-2">{k}</span>
              <span className="font-mono text-[10px] text-faint">{sub}</span>
              <span className="tnum w-10 text-right font-mono text-[12px] text-fg">{Math.round(v)}%</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${v}%`, background: c }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export default memo(System)
