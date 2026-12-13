import { useEffect, useRef, useState } from 'react'

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval)
    return () => clearInterval(t)
  }, [interval])
  return now
}

export function useInterval(fn: () => void, ms: number | null) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (ms === null) return
    const t = setInterval(() => ref.current(), ms)
    return () => clearInterval(t)
  }, [ms])
}

export function useOutside(
  ref: React.RefObject<HTMLElement | null>,
  onOutside: () => void,
  enabled = true,
  ignore?: React.RefObject<HTMLElement | null>,
) {
  const cb = useRef(onOutside)
  cb.current = onOutside
  useEffect(() => {
    if (!enabled) return
    const h = (e: PointerEvent) => {
      if (ignore?.current?.contains(e.target as Node)) return
      if (ref.current && !ref.current.contains(e.target as Node)) cb.current()
    }
    window.addEventListener('pointerdown', h, true)
    return () => window.removeEventListener('pointerdown', h, true)
  }, [ref, enabled, ignore])
}
