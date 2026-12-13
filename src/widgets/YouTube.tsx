import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Tv, X } from 'lucide-react'
import type { WidgetProps } from './types'
import { useInterval } from '../lib/hooks'
import { getExtYouTube, isExtensionEnv, type ExtYouTubeItem, type ExtYouTubeState } from '../lib/extMusic'
import { cn } from '../lib/util'

function parseYouTubeId(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.split('/').filter(Boolean)[0]
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }
    const v = u.searchParams.get('v')
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v
    const parts = u.pathname.split('/').filter(Boolean)
    const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live')
    if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) return parts[idx + 1]
  } catch {}
  return null
}

function YouTubeWidget({ data, update, preview }: WidgetProps) {
  const [input, setInput] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [bgState, setBgState] = useState<ExtYouTubeState | null>(null)
  const lockedStartRef = useRef<{ id: string; start: number }>({ id: '', start: 0 })

  const manualId = (data.videoId as string | undefined) || ''
  const queue = (data.queue as ExtYouTubeItem[] | undefined) ?? []

  const pollBg = useCallback(async () => {
    if (!isExtensionEnv()) return
    const res = await getExtYouTube()
    setBgState(res?.active ? res : null)
  }, [])

  useEffect(() => {
    if (preview) return
    pollBg()
  }, [preview, pollBg])

  useInterval(pollBg, preview ? null : 2000)

  const activeId = manualId || (!preview ? bgState?.videoId || '' : '')
  const activeTitle = manualId ? (data.title as string | undefined) || 'YouTube Video' : bgState?.title || 'YouTube Video'
  const activeChannel = manualId ? (data.channel as string | undefined) || '' : bgState?.channel || ''
  if (lockedStartRef.current.id !== activeId) {
    lockedStartRef.current = {
      id: activeId,
      start: !manualId && bgState?.currentTime ? Math.max(0, bgState.currentTime) : 0,
    }
  }
  const startSec = lockedStartRef.current.start
  const upNext: ExtYouTubeItem[] = bgState?.upNext?.length ? bgState.upNext : queue

  const submitUrl = (e: React.FormEvent) => {
    e.preventDefault()
    const id = parseYouTubeId(input)
    if (!id) return
    update({ videoId: id, title: '', channel: '' })
    setInput('')
  }

  if (preview) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <div className="grid size-10 place-items-center rounded-[6px] border border-line bg-raised text-coral">
          <Tv size={18} />
        </div>
        <div className="text-[12.5px] font-medium text-fg">YouTube Video</div>
        <div className="font-mono text-[10px] text-muted">Paste URL or sync background tab</div>
      </div>
    )
  }

  if (!activeId) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-3 text-center">
        <div className="grid size-10 place-items-center rounded-[6px] border border-line bg-raised text-muted">
          <Tv size={18} />
        </div>
        <div>
          <div className="text-[13px] font-medium text-fg">No video loaded</div>
          <div className="mt-0.5 font-mono text-[10.5px] text-muted">Add a YouTube URL or play anything in the background</div>
        </div>
        <form onSubmit={submitUrl} data-nodrag className="flex w-full max-w-[280px] items-center gap-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste YouTube URL or ID…"
            className="h-8 min-w-0 flex-1 rounded-[5px] border border-line bg-surface px-2.5 text-[11.5px] text-fg outline-none placeholder:text-faint focus:border-line-strong"
          />
          <button
            type="submit"
            aria-label="Load video"
            className="grid size-8 shrink-0 place-items-center rounded-[5px] bg-coral text-[#1a1210] hover:opacity-90"
          >
            <Plus size={14} />
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[5px] border border-line bg-black">
        <iframe
          key={activeId}
          src={`https://www.youtube.com/embed/${encodeURIComponent(activeId)}?rel=0&modestbranding=1${startSec > 0 ? `&start=${startSec}` : ''}`}
          title={activeTitle}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="size-full border-0"
        />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-medium text-fg">{activeTitle}</div>
          {activeChannel && <div className="truncate font-mono text-[10px] text-muted">{activeChannel}</div>}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {manualId && (
            <button
              type="button"
              data-nodrag
              title="Clear video"
              aria-label="Clear video"
              onClick={() => update({ videoId: '', title: '', channel: '' })}
              className="grid size-6 place-items-center rounded text-muted hover:bg-hover hover:text-fg"
            >
              <X size={12} />
            </button>
          )}
          <button
            type="button"
            data-nodrag
            onClick={() => setDrawerOpen((o) => !o)}
            className={cn(
              'flex h-6 items-center gap-1 rounded-[4px] border px-2 font-mono text-[10px] transition-colors',
              drawerOpen ? 'border-coral/50 bg-coral-soft text-fg' : 'border-line text-muted hover:border-line-strong hover:text-fg',
            )}
          >
            Up next
            {drawerOpen ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div
          data-scroll
          data-nodrag
          className="scroll-thin mt-2 max-h-[148px] shrink-0 space-y-1 overflow-y-auto rounded-[5px] border border-line bg-surface/90 p-1.5"
        >
          <form onSubmit={submitUrl} className="mb-1.5 flex items-center gap-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Load another URL…"
              className="h-7 min-w-0 flex-1 rounded-[4px] border border-line bg-bg px-2 text-[11px] text-fg outline-none placeholder:text-faint focus:border-line-strong"
            />
            <button
              type="submit"
              aria-label="Load URL"
              className="grid size-7 shrink-0 place-items-center rounded-[4px] border border-line bg-raised text-fg-2 hover:text-fg"
            >
              <Plus size={12} />
            </button>
          </form>

          {upNext.length > 0 ? (
            upNext.map((item) => (
              <button
                key={item.videoId}
                type="button"
                onClick={() => {
                  update({ videoId: item.videoId, title: item.title, channel: item.channel })
                  setDrawerOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-[4px] p-1 text-left transition-colors hover:bg-hover"
              >
                <img
                  src={item.thumbnail || `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`}
                  alt=""
                  className="h-8 w-14 shrink-0 rounded-[3px] bg-raised object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-medium text-fg">{item.title}</div>
                  <div className="truncate font-mono text-[9.5px] text-muted">
                    {item.channel}
                    {item.duration ? ` · ${item.duration}` : ''}
                  </div>
                </div>
              </button>
            ))
          ) : (
            <div className="py-2 text-center font-mono text-[10px] text-faint">
              No queued videos — play a YouTube tab or paste a URL above.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(YouTubeWidget)
