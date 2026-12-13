import { memo, useState } from 'react'
import { ExternalLink, Pencil, Plus, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { cn, uid } from '../lib/util'

interface Bookmark {
  id: string
  title: string
  url: string
}

function normalizeUrl(raw: string) {
  const s = raw.trim()
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : `https://${s}`
}

function domainOf(url: string) {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

function Favicon({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false)
  const host = domainOf(url)
  if (!host || failed) {
    return (
      <span className="grid size-6 place-items-center rounded-md bg-coral/15 font-mono text-[11px] font-semibold text-coral">
        {(title[0] || '?').toUpperCase()}
      </span>
    )
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
      alt=""
      onError={() => setFailed(true)}
      className="size-6 rounded-md object-contain"
    />
  )
}

function Bookmarks({ data, width, update, preview }: WidgetProps) {
  const links: Bookmark[] = data.links ?? [
    { id: '1', title: 'GitHub', url: 'https://github.com' },
    { id: '2', title: 'YouTube', url: 'https://youtube.com' },
    { id: '3', title: 'Gmail', url: 'https://mail.google.com' },
    { id: '4', title: 'ChatGPT', url: 'https://chatgpt.com' },
  ]
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')

  const cols = width >= 360 ? 'grid-cols-4' : width >= 260 ? 'grid-cols-3' : 'grid-cols-2'

  const addLink = () => {
    const cleanUrl = normalizeUrl(url)
    if (!cleanUrl) return
    const cleanTitle = title.trim() || domainOf(cleanUrl).replace(/^www\./, '') || 'Link'
    update({ links: [...links, { id: uid(), title: cleanTitle, url: cleanUrl }] }, true)
    setTitle('')
    setUrl('')
  }

  const removeLink = (id: string) => {
    update({ links: links.filter((l) => l.id !== id) }, true)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between pb-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">Bookmarks</span>
        {!preview && (
          <button
            onClick={() => setEditing((v) => !v)}
            aria-label={editing ? 'Done editing' : 'Edit bookmarks'}
            className={cn(
              'grid size-6 place-items-center rounded transition-colors',
              editing ? 'bg-coral text-[#1a1210]' : 'text-faint hover:bg-raised hover:text-fg',
            )}
          >
            <Pencil size={11} />
          </button>
        )}
      </div>

      <div data-scroll className={cn('scroll-thin -mx-1 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-1', cols)}>
        {links.map((l) => (
          <div key={l.id} className="group/b relative">
            <a
              href={preview ? undefined : l.url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                if (preview || editing) e.preventDefault()
              }}
              className="flex flex-col items-center gap-1.5 rounded-lg border border-line/70 bg-raised/50 px-2 py-2.5 text-center transition-colors hover:border-line-strong hover:bg-raised"
            >
              <Favicon url={l.url} title={l.title} />
              <span className="w-full truncate text-[11.5px] font-medium text-fg-2">{l.title}</span>
            </a>
            {editing && (
              <button
                onClick={() => removeLink(l.id)}
                aria-label={`Remove ${l.title}`}
                className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-coral text-[#1a1210] shadow"
              >
                <X size={10} />
              </button>
            )}
          </div>
        ))}
        {links.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-6 text-[12px] text-faint">
            <ExternalLink size={16} className="mb-1 opacity-50" />
            No bookmarks yet
          </div>
        )}
      </div>

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addLink()
          }}
          className="mt-2 space-y-1.5 border-t border-line pt-2"
        >
          <div className="flex items-center gap-1.5">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Name"
              className="w-20 rounded bg-raised px-2 py-1 text-[11.5px] text-fg outline-none placeholder:text-faint"
            />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="min-w-0 flex-1 rounded bg-raised px-2 py-1 text-[11.5px] text-fg outline-none placeholder:text-faint"
            />
            <button
              type="submit"
              aria-label="Add bookmark"
              className="grid size-6 shrink-0 place-items-center rounded bg-coral text-[#1a1210]"
            >
              <Plus size={13} />
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default memo(Bookmarks)
