import { memo, useEffect, useState } from 'react'
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn, pad } from '../lib/util'

type Mode = 'focus' | 'short' | 'long'

const DURATIONS: Record<Mode, number> = {
  focus: 25 * 60 * 1000,
  short: 5 * 60 * 1000,
  long: 15 * 60 * 1000,
}

const LABELS: Record<Mode, string> = {
  focus: 'Focus',
  short: 'Short break',
  long: 'Long break',
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.12)
      gain.gain.setValueAtTime(0.001, now + i * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.12 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.45)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.12)
      osc.stop(now + i * 0.12 + 0.5)
    })
  } catch {
    // Ignore audio errors
  }
}

function Pomodoro({ data, width, height, update, preview }: WidgetProps) {
  const mode: Mode = data.mode === 'short' || data.mode === 'long' ? data.mode : 'focus'
  const running = !!data.running && !preview
  const endAt: number = data.endAt ?? 0
  const remainingMs: number = data.remainingMs ?? DURATIONS[mode]
  const sessions: number = data.sessions ?? 0
  const sound = data.sound !== false

  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [running])

  const leftMs = running ? Math.max(0, endAt - now) : remainingMs

  useEffect(() => {
    if (!running || leftMs > 0) return
    if (sound) playChime()
    const nextSessions = mode === 'focus' ? sessions + 1 : sessions
    const nextMode: Mode = mode === 'focus' ? (nextSessions % 4 === 0 ? 'long' : 'short') : 'focus'
    update(
      {
        running: false,
        mode: nextMode,
        remainingMs: DURATIONS[nextMode],
        endAt: 0,
        sessions: nextSessions,
      },
      false,
    )
  }, [running, leftMs, mode, sessions, sound, update])

  const totalMs = DURATIONS[mode]
  const pct = Math.max(0, Math.min(100, ((totalMs - leftMs) / totalMs) * 100))
  const totalSec = Math.ceil(leftMs / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60

  const toggle = () => {
    if (preview) return
    if (running) {
      update({ running: false, remainingMs: Math.max(0, endAt - Date.now()), endAt: 0 }, false)
    } else {
      const startFrom = leftMs > 0 ? leftMs : DURATIONS[mode]
      setNow(Date.now())
      update({ running: true, endAt: Date.now() + startFrom, remainingMs: startFrom }, false)
    }
  }

  const reset = () => {
    if (preview) return
    update({ running: false, remainingMs: DURATIONS[mode], endAt: 0 }, false)
  }

  const switchMode = (next: Mode) => {
    if (preview) return
    update({ running: false, mode: next, remainingMs: DURATIONS[next], endAt: 0 }, false)
  }

  const skip = () => {
    if (preview) return
    const nextMode: Mode = mode === 'focus' ? 'short' : 'focus'
    switchMode(nextMode)
  }

  const expanded = width >= 280 || height >= 230

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        {expanded ? (
          <div className="flex items-center gap-1 rounded-md bg-raised p-0.5">
            {(['focus', 'short', 'long'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  mode === m ? 'bg-coral text-[#1a1210]' : 'text-muted hover:text-fg',
                )}
              >
                {m === 'focus' ? 'Focus' : m === 'short' ? 'Short' : 'Long'}
              </button>
            ))}
          </div>
        ) : (
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-coral">{LABELS[mode]}</span>
        )}

        <button
          onClick={() => update({ sound: !sound }, true)}
          aria-label={sound ? 'Mute chime' : 'Enable chime'}
          className="grid size-6 place-items-center rounded text-faint hover:bg-raised hover:text-fg"
        >
          {sound ? <Volume2 size={12} /> : <VolumeX size={12} />}
        </button>
      </div>

      <div className="my-auto flex flex-col items-center py-2">
        <div className="tnum font-light leading-none tracking-[-0.04em] text-fg" style={{ fontSize: expanded ? 48 : 38 }}>
          {pad(mins)}:{pad(secs)}
        </div>
        <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-coral transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line pt-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggle}
            aria-label={running ? 'Pause timer' : 'Start timer'}
            className="flex h-7 items-center gap-1.5 rounded-md bg-coral px-3 text-[12px] font-medium text-[#1a1210] transition-opacity hover:opacity-90"
          >
            {running ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={reset}
            aria-label="Reset timer"
            className="grid size-7 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg"
          >
            <RotateCcw size={13} />
          </button>
          <button
            onClick={skip}
            aria-label="Skip phase"
            className="grid size-7 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg"
          >
            <SkipForward size={13} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-faint">
          <span className="tnum text-fg-2">{sessions}</span>
          <span>{sessions === 1 ? 'session' : 'sessions'}</span>
        </div>
      </div>
    </div>
  )
}

export default memo(Pomodoro)
