import { memo, useEffect, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn } from '../lib/util'
import { pickImage } from '../lib/image'

const SIZES: Record<string, string> = {
  sm: 'font-mono text-[11px] uppercase tracking-[0.12em] text-muted',
  md: 'text-[15px] leading-snug text-fg-2',
  lg: 'text-[28px] font-medium tracking-[-0.02em] leading-tight text-fg',
  xl: 'text-[56px] font-light tracking-[-0.04em] leading-none text-fg',
}

export const TextEl = memo(function TextEl({ data, update }: WidgetProps) {
  const [editing, setEditing] = useState(!!data.autoEdit)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (editing) {
      ref.current?.focus()
      ref.current?.select()
      if (data.autoEdit) update({ autoEdit: false })
    }
  }, [editing])
  const cls = SIZES[data.size ?? 'md']
  return editing ? (
    <textarea
      ref={ref}
      data-nodrag
      value={data.text}
      onChange={(e) => update({ text: e.target.value })}
      onBlur={() => setEditing(false)}
      onKeyDown={(e) => e.key === 'Escape' && (e.currentTarget as HTMLTextAreaElement).blur()}
      className={cn('size-full resize-none overflow-hidden bg-transparent outline-none', cls)}
    />
  ) : (
    <div onDoubleClick={() => setEditing(true)} className={cn('size-full cursor-default whitespace-pre-wrap break-words', cls)}>
      {data.text || <span className="text-faint">Double-click to edit</span>}
    </div>
  )
})

const FILLS: Record<string, string> = {
  outline: 'border border-dashed border-line-strong bg-transparent',
  surface: 'border border-line bg-surface',
  coral: 'bg-coral/85',
  violet: 'bg-violet/80',
}

export const ShapeEl = memo(function ShapeEl({ data }: WidgetProps) {
  return <div className={cn('size-full', FILLS[data.fill ?? 'outline'], data.kind === 'ellipse' ? 'rounded-full' : 'rounded-[3px]')} />
})

export const ImageEl = memo(function ImageEl({ data, update }: WidgetProps) {
  if (!data.src)
    return (
      <button
        onClick={async () => {
          const img = await pickImage()
          if (img) update({ src: img.src }, true)
        }}
        className="grid size-full place-items-center rounded-[4px] border border-dashed border-line-strong text-faint hover:text-fg-2"
      >
        <span className="flex flex-col items-center gap-2 text-[11px]">
          <ImagePlus size={18} /> Choose image
        </span>
      </button>
    )
  return (
    <img
      src={data.src}
      alt=""
      draggable={false}
      className="size-full rounded-[4px] ring-1 ring-line"
      style={{ objectFit: (data.fit ?? 'cover') as 'cover' | 'contain' }}
    />
  )
})
