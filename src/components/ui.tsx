import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { useOutside } from '../lib/hooks'
import { cn } from '../lib/util'

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? '⌘' : 'Ctrl+'

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('font-mono text-[10px] tracking-wide text-faint', className)}>{children}</span>
}

type Placement = 'bottom-start' | 'bottom-end' | 'right-start' | 'top'

export function Popover({
  anchor,
  open,
  onClose,
  placement = 'bottom-start',
  children,
  className,
}: {
  anchor: React.RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  placement?: Placement
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  useOutside(ref, onClose, open, anchor)
  useLayoutEffect(() => {
    if (!open || !anchor.current || !ref.current) return setPos(null)
    const a = anchor.current.getBoundingClientRect()
    const p = ref.current.getBoundingClientRect()
    let left = a.left
    let top = a.bottom + 6
    if (placement === 'bottom-end') left = a.right - p.width
    if (placement === 'right-start') {
      left = a.right + 10
      top = a.top
    }
    if (placement === 'top') {
      left = a.left + a.width / 2 - p.width / 2
      top = a.top - p.height - 10
    }
    left = Math.max(8, Math.min(left, innerWidth - p.width - 8))
    top = Math.max(8, Math.min(top, innerHeight - p.height - 8))
    setPos({ left, top })
  }, [open, placement, anchor])
  if (!open) return null
  return createPortal(
    <div
      ref={ref}
      onPointerDown={(e) => {
        // Clicking the anchor again should toggle, not reopen.
        e.stopPropagation()
      }}
      className={cn(
        'fixed z-[60] min-w-[200px] rounded-[6px] border border-line-strong bg-surface p-1 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.45)]',
        pos ? 'animate-pop' : 'invisible',
        className,
      )}
      style={pos ?? { left: 0, top: 0 }}
    >
      {children}
    </div>,
    document.body,
  )
}

export function MenuItem({
  icon,
  children,
  hint,
  onClick,
  danger,
  checked,
  disabled,
}: {
  icon?: ReactNode
  children: ReactNode
  hint?: ReactNode
  onClick?: () => void
  danger?: boolean
  checked?: boolean
  disabled?: boolean
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-8 w-full items-center gap-2.5 rounded-[4px] px-2 text-left text-[12.5px] transition-colors disabled:opacity-40',
        danger ? 'text-bad hover:bg-bad/10' : 'text-fg-2 hover:bg-hover hover:text-fg',
      )}
    >
      {icon !== undefined && <span className="grid w-4 shrink-0 place-items-center text-muted">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked !== undefined && (checked ? <Check size={13} className="text-coral" /> : <span className="w-[13px]" />)}
      {hint && <Kbd>{hint}</Kbd>}
    </button>
  )
}

export const MenuSep = () => <div className="my-1 h-px bg-line" />
export const MenuLabel = ({ children }: { children: ReactNode }) => <div className="label px-2 pb-1 pt-2 !text-[9.5px] !text-faint">{children}</div>

export function Tooltip({ label, hint, side = 'right', children }: { label: string; hint?: string; side?: 'right' | 'top'; children: ReactNode }) {
  return (
    <div className="group/tt relative">
      {children}
      <div
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-[70] flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-line-strong bg-surface px-2 py-1 text-[11.5px] text-fg opacity-0 shadow-lg transition-opacity delay-0 duration-100 group-hover/tt:opacity-100 group-hover/tt:delay-300',
          side === 'right' ? 'left-full top-1/2 ml-3 -translate-y-1/2' : 'bottom-full left-1/2 mb-3 -translate-x-1/2',
        )}
      >
        {label}
        {hint && <Kbd className="text-muted">{hint}</Kbd>}
      </div>
    </div>
  )
}

export function Modal({ onClose, children, className, label }: { onClose: () => void; children: ReactNode; className?: string; label: string }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[80] grid animate-fade place-items-center bg-black/55 p-6"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          'animate-pop overflow-hidden rounded-[8px] border border-line-strong bg-surface shadow-[0_32px_80px_-20px_rgba(0,0,0,0.5)]',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-[16px] w-[28px] shrink-0 rounded-full transition-colors', on ? 'bg-coral' : 'bg-line-strong')}
    >
      <span className={cn('absolute left-0 top-[2px] size-3 rounded-full bg-white shadow-sm transition-transform duration-150', on ? 'translate-x-[14px]' : 'translate-x-[2px]')} />
    </button>
  )
}

export function GitHubIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z" />
    </svg>
  )
}

export function Logo({ size = 22, animate = false }: { size?: number; animate?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden className="text-fg">
      {[0, 1, 2].flatMap((r) =>
        [0, 1, 2].map((c) => {
          const isAccent = r === 2 && c === 2
          const delay = `${((r * 3 + c) * 1.37) % 7}s`
          return (
            <circle
              key={`${r}${c}`}
              cx={4 + c * 7}
              cy={4 + r * 7}
              r={isAccent ? 3 : 1.6}
              fill={isAccent ? 'var(--color-coral)' : 'currentColor'}
              style={
                animate
                  ? {
                      transformOrigin: `${4 + c * 7}px ${4 + r * 7}px`,
                      animation: `dot-twinkle 7.5s ease-in-out ${delay} infinite`,
                    }
                  : undefined
              }
            />
          )
        }),
      )}
    </svg>
  )
}
