import { memo, useState } from 'react'
import { ArrowLeftRight, Check, Copy, Delete } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn } from '../lib/util'

// Safe recursive-descent math evaluator (no eval / Function)
function evaluateExpr(raw: string): number | null {
  const s = raw.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, String(Math.PI))
  if (!s) return null
  let i = 0

  const parseExpr = (): number => {
    let left = parseTerm()
    while (i < s.length && (s[i] === '+' || s[i] === '-')) {
      const op = s[i++]
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  const parseTerm = (): number => {
    let left = parsePower()
    while (i < s.length && (s[i] === '*' || s[i] === '/' || s[i] === '%')) {
      const op = s[i++]
      const right = parsePower()
      if (op === '*') left *= right
      else if (op === '/') left /= right
      else left %= right
    }
    return left
  }

  const parsePower = (): number => {
    let base = parseUnary()
    if (i < s.length && s[i] === '^') {
      i++
      base = Math.pow(base, parsePower())
    }
    return base
  }

  const parseUnary = (): number => {
    if (s[i] === '-') {
      i++
      return -parseUnary()
    }
    if (s[i] === '+') {
      i++
      return parseUnary()
    }
    return parseAtom()
  }

  const parseAtom = (): number => {
    if (s[i] === '(') {
      i++
      const val = parseExpr()
      if (s[i] === ')') i++
      return val
    }
    const start = i
    while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) i++
    if (start === i) throw new Error('Invalid token')
    return Number(s.slice(start, i))
  }

  try {
    const res = parseExpr()
    if (i !== s.length || !Number.isFinite(res)) return null
    return Math.round(res * 1e10) / 1e10
  } catch {
    return null
  }
}

type Category = 'length' | 'weight' | 'temp' | 'data'

const UNITS: Record<Category, { label: string; units: { id: string; label: string; toBase: (v: number) => number; fromBase: (v: number) => number }[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'm', label: 'm', toBase: (v) => v, fromBase: (v) => v },
      { id: 'km', label: 'km', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'cm', label: 'cm', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      { id: 'mi', label: 'mi', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
      { id: 'ft', label: 'ft', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { id: 'in', label: 'in', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      { id: 'kg', label: 'kg', toBase: (v) => v, fromBase: (v) => v },
      { id: 'g', label: 'g', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'lb', label: 'lb', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
      { id: 'oz', label: 'oz', toBase: (v) => v * 0.02834952, fromBase: (v) => v / 0.02834952 },
    ],
  },
  temp: {
    label: 'Temp',
    units: [
      { id: 'C', label: '°C', toBase: (v) => v, fromBase: (v) => v },
      { id: 'F', label: '°F', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: 'K', label: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  data: {
    label: 'Data',
    units: [
      { id: 'MB', label: 'MB', toBase: (v) => v * 1024 * 1024, fromBase: (v) => v / (1024 * 1024) },
      { id: 'GB', label: 'GB', toBase: (v) => v * 1024 ** 3, fromBase: (v) => v / 1024 ** 3 },
      { id: 'TB', label: 'TB', toBase: (v) => v * 1024 ** 4, fromBase: (v) => v / 1024 ** 4 },
      { id: 'KB', label: 'KB', toBase: (v) => v * 1024, fromBase: (v) => v / 1024 },
    ],
  },
}

function Calculator({ data, width, height, update }: WidgetProps) {
  const tab: 'calc' | 'convert' = data.tab === 'convert' ? 'convert' : 'calc'
  const [expr, setExpr] = useState('')
  const [history, setHistory] = useState<{ q: string; a: string }[]>([])
  const [copied, setCopied] = useState(false)

  // Converter state
  const [cat, setCat] = useState<Category>('length')
  const [val, setVal] = useState('1')
  const [fromIdx, setFromIdx] = useState(1) // km
  const [toIdx, setToIdx] = useState(3) // mi

  const live = evaluateExpr(expr)
  const expanded = width >= 280 || height >= 300

  const press = (key: string) => {
    if (key === 'C') {
      setExpr('')
      return
    }
    if (key === '=') {
      if (live !== null) {
        const ans = String(live)
        setHistory((h) => [{ q: expr, a: ans }, ...h].slice(0, 3))
        setExpr(ans)
      }
      return
    }
    setExpr((e) => e + key)
  }

  const copyOut = (text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  const unitList = UNITS[cat].units
  const uFrom = unitList[Math.min(fromIdx, unitList.length - 1)]
  const uTo = unitList[Math.min(toIdx, unitList.length - 1)]
  const numVal = Number(val)
  const converted = Number.isFinite(numVal) && val !== '' ? Math.round(uTo.fromBase(uFrom.toBase(numVal)) * 1e6) / 1e6 : null

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-md bg-raised p-0.5">
          {(['calc', 'convert'] as const).map((t) => (
            <button
              key={t}
              onClick={() => update({ tab: t }, false)}
              className={cn(
                'rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                tab === t ? 'bg-coral text-[#1a1210]' : 'text-muted hover:text-fg',
              )}
            >
              {t === 'calc' ? 'Calc' : 'Convert'}
            </button>
          ))}
        </div>
        {tab === 'calc' && live !== null && (
          <button
            onClick={() => copyOut(String(live))}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-faint hover:bg-raised hover:text-fg"
          >
            {copied ? <Check size={10} className="text-coral" /> : <Copy size={10} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {tab === 'calc' ? (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
          {expanded && history.length > 0 && (
            <div className="space-y-0.5 border-b border-line pb-1.5">
              {history.map((h, idx) => (
                <button
                  key={idx}
                  onClick={() => setExpr(h.a)}
                  className="flex w-full items-center justify-between font-mono text-[10.5px] text-faint hover:text-fg"
                >
                  <span className="truncate">{h.q}</span>
                  <span className="tnum text-muted">= {h.a}</span>
                </button>
              ))}
            </div>
          )}

          <div className="rounded-md bg-raised/70 px-2.5 py-2 text-right">
            <input
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  press('=')
                }
              }}
              placeholder="0"
              className="tnum w-full bg-transparent text-right font-mono text-[16px] text-fg outline-none placeholder:text-faint"
            />
            <div className="tnum mt-0.5 h-4 font-mono text-[11.5px] text-coral">
              {live !== null && expr !== String(live) ? `= ${live}` : ''}
            </div>
          </div>

          <div className="grid flex-1 grid-cols-4 gap-1">
            {['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='].map((k) => {
              const isEq = k === '='
              const isOp = ['÷', '×', '-', '+', '(', ')'].includes(k)
              return (
                <button
                  key={k}
                  onClick={() => (k === '⌫' ? setExpr((e) => e.slice(0, -1)) : press(k))}
                  className={cn(
                    'grid place-items-center rounded-md font-mono text-[13px] transition-colors',
                    isEq
                      ? 'bg-coral font-semibold text-[#1a1210] hover:opacity-90'
                      : isOp
                        ? 'bg-raised text-coral hover:bg-hover'
                        : k === 'C'
                          ? 'bg-raised text-muted hover:bg-hover hover:text-fg'
                          : 'bg-raised/60 text-fg hover:bg-hover',
                  )}
                >
                  {k === '⌫' ? <Delete size={13} /> : k}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-2.5">
          <div className="grid grid-cols-4 gap-1">
            {(Object.keys(UNITS) as Category[]).map((c) => (
              <button
                key={c}
                onClick={() => {
                  setCat(c)
                  setFromIdx(0)
                  setToIdx(1)
                }}
                className={cn(
                  'rounded py-1 font-mono text-[10.5px] transition-colors',
                  cat === c ? 'bg-raised text-coral' : 'text-faint hover:text-fg',
                )}
              >
                {UNITS[c].label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-md border border-line bg-raised/60 px-2.5 py-2">
              <input
                type="number"
                value={val}
                onChange={(e) => setVal(e.target.value)}
                className="tnum min-w-0 flex-1 bg-transparent font-mono text-[15px] text-fg outline-none"
              />
              <select
                value={fromIdx}
                onChange={(e) => setFromIdx(Number(e.target.value))}
                className="bg-transparent font-mono text-[12px] text-coral outline-none"
              >
                {unitList.map((u, idx) => (
                  <option key={u.id} value={idx} className="bg-[#18181b] text-white">
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center">
              <button
                onClick={() => {
                  setFromIdx(toIdx)
                  setToIdx(fromIdx)
                }}
                aria-label="Swap units"
                className="grid size-6 place-items-center rounded-full bg-raised text-muted hover:text-coral"
              >
                <ArrowLeftRight size={12} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-raised/60 px-2.5 py-2">
              <span className="tnum truncate font-mono text-[15px] text-fg">
                {converted !== null ? converted : '—'}
              </span>
              <select
                value={toIdx}
                onChange={(e) => setToIdx(Number(e.target.value))}
                className="bg-transparent font-mono text-[12px] text-coral outline-none"
              >
                {unitList.map((u, idx) => (
                  <option key={u.id} value={idx} className="bg-[#18181b] text-white">
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="font-mono text-[10px] text-faint">
            Instant {UNITS[cat].label.toLowerCase()} conversion
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(Calculator)
