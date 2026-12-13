import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { useStore } from '../store'
import { META } from '../widgets/meta'
import { cn } from '../lib/util'

export default function DynamicIsland() {
  const lastAdded = useStore((s) => s.lastAdded)
  const clearLastAdded = useStore((s) => s.clearLastAdded)
  const updateNotice = useStore((s) => s.updateNotice)
  const setUpdateNotice = useStore((s) => s.setUpdateNotice)
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [pulse, setPulse] = useState(false)

  const mode = lastAdded ? 'added' : updateNotice ? 'update' : null

  useEffect(() => {
    if (!lastAdded && !updateNotice) {
      setOpen(false)
      return
    }
    setOpen(true)
    setPulse(true)
    const pTimer = window.setTimeout(() => setPulse(false), 260)
    return () => window.clearTimeout(pTimer)
  }, [lastAdded, updateNotice])

  useEffect(() => {
    if (!open || hovered) return
    const delay = mode === 'update' ? 4500 : 2200
    const t = window.setTimeout(() => {
      setOpen(false)
      window.setTimeout(() => {
        if (lastAdded) clearLastAdded()
        if (updateNotice) setUpdateNotice(null)
      }, 320)
    }, delay)
    return () => window.clearTimeout(t)
  }, [open, hovered, mode, lastAdded, updateNotice, clearLastAdded, setUpdateNotice])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!mode) return null

  const isUpdate = mode === 'update' && updateNotice
  const meta = lastAdded ? META[lastAdded.type] : null
  const Icon = meta ? meta.icon : Download

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-[75] -translate-x-1/2">
      <button
        type="button"
        aria-live="polite"
        aria-label={isUpdate ? `Update available v${updateNotice.version}` : `Added ${lastAdded!.name} +${lastAdded!.count}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => {
          const s = useStore.getState()
          if (isUpdate) {
            s.setModal('settings')
            setUpdateNotice(null)
          } else if (lastAdded) {
            if (!s.modal) s.focusWidget(lastAdded.id)
          }
          setOpen(false)
        }}
        className={cn(
          'pointer-events-auto flex items-center gap-2.5 overflow-hidden rounded-full border border-line-strong bg-[#0d0d0e]/95 px-2.5 py-1.5 text-left shadow-[0_18px_42px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md',
          'motion-reduce:transition-none transition-all duration-300 ease-[cubic-bezier(0.22,1.28,0.36,1)]',
          open
            ? 'max-w-[360px] scale-100 opacity-100 blur-0'
            : 'pointer-events-none max-w-[110px] -translate-y-2 scale-90 opacity-0 blur-[6px]',
          pulse && 'scale-[1.04]',
        )}
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-coral/15 text-coral">
          <Icon size={13} />
        </span>
        {isUpdate ? (
          <>
            <span className="flex min-w-0 items-baseline gap-1.5 pr-0.5 text-[12px]">
              <span className="shrink-0 text-white/65">Update</span>
              <span className="truncate font-medium text-white">v{updateNotice.version}</span>
            </span>
            <span className="shrink-0 rounded-full bg-coral px-2 py-0.5 font-mono text-[10px] font-semibold leading-none text-[#1a1210]">
              New
            </span>
          </>
        ) : (
          <>
            <span className="flex min-w-0 items-baseline gap-1.5 pr-0.5 text-[12px]">
              <span className="shrink-0 text-white/65">Added</span>
              <span className="truncate font-medium text-white">{lastAdded!.name}</span>
            </span>
            <span
              className={cn(
                'shrink-0 rounded-full bg-coral px-2 py-0.5 font-mono text-[10.5px] font-semibold leading-none text-[#1a1210] transition-transform duration-200',
                pulse && 'scale-110',
              )}
            >
              +{lastAdded!.count}
            </span>
          </>
        )}
      </button>
    </div>
  )
}
