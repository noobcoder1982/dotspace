import { memo, useRef, useState } from 'react'
import { Image as ImageIcon, Link2, Upload, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn } from '../lib/util'

function ImageFrame({ data, update, preview }: WidgetProps) {
  const src: string = data.src ?? ''
  const caption: string = data.caption ?? ''
  const fit: 'cover' | 'contain' = data.fit === 'contain' ? 'contain' : 'cover'
  const [editing, setEditing] = useState(false)
  const [urlDraft, setUrlDraft] = useState(src)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update({ src: reader.result }, true)
        setEditing(false)
      }
    }
    reader.readAsDataURL(file)
  }

  const saveUrl = () => {
    const clean = urlDraft.trim()
    if (!clean) return
    update({ src: clean }, true)
    setEditing(false)
  }

  return (
    <div className="group/img relative flex h-full flex-col overflow-hidden rounded-lg">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {src ? (
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-md bg-raised/40">
          <img
            src={src}
            alt={caption || 'Pinned media'}
            className={cn('h-full w-full', fit === 'contain' ? 'object-contain' : 'object-cover')}
          />

          {!preview && (
            <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 transition-opacity group-hover/img:opacity-100">
              <button
                onClick={() => {
                  setUrlDraft(src.startsWith('data:') ? '' : src)
                  setEditing(true)
                }}
                className="rounded-md bg-black/65 px-2 py-1 text-[10.5px] font-medium text-white backdrop-blur-sm hover:bg-black/80"
              >
                Change
              </button>
              <button
                onClick={() => update({ src: '' }, true)}
                aria-label="Clear image"
                className="grid size-6 place-items-center rounded-md bg-black/65 text-white backdrop-blur-sm hover:bg-black/80"
              >
                <X size={11} />
              </button>
            </div>
          )}

          {caption && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-2.5 pb-2 pt-5 text-[11.5px] text-white">
              {caption}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-line-strong bg-raised/30 p-3 text-center">
          <ImageIcon size={22} className="text-faint" />
          <div className="text-[12px] text-muted">Pin a photo or GIF</div>
          {!preview && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1 rounded-md bg-coral px-2.5 py-1 text-[11px] font-medium text-[#1a1210]"
              >
                <Upload size={11} /> Upload
              </button>
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1 rounded-md bg-raised px-2.5 py-1 text-[11px] text-fg-2 hover:bg-hover"
              >
                <Link2 size={11} /> URL
              </button>
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="absolute inset-0 z-10 flex flex-col justify-center gap-2 rounded-md bg-surface/95 p-3 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted">Image / GIF</span>
            <button onClick={() => setEditing(false)} className="text-faint hover:text-fg">
              <X size={13} />
            </button>
          </div>
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="Paste image or GIF URL..."
            className="rounded border border-line bg-raised px-2 py-1.5 text-[12px] text-fg outline-none focus:border-coral"
          />
          <input
            value={caption}
            onChange={(e) => update({ caption: e.target.value })}
            placeholder="Optional caption..."
            className="rounded border border-line bg-raised px-2 py-1.5 text-[12px] text-fg outline-none focus:border-coral"
          />
          <div className="flex items-center gap-1.5 pt-1">
            <button
              onClick={saveUrl}
              className="flex-1 rounded bg-coral py-1.5 text-[11.5px] font-medium text-[#1a1210]"
            >
              Save URL
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded bg-raised px-2.5 py-1.5 text-[11.5px] text-fg-2 hover:bg-hover"
            >
              Upload file
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(ImageFrame)
