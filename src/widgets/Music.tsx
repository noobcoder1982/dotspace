import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, RefreshCw, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import type { WidgetProps } from './types'
import { useInterval } from '../lib/hooks'
import { useStore } from '../store'
import { cn } from '../lib/util'
import {
  getSpotifyAuthState,
  getSpotifyPlaylists,
  getSpotifyTracks,
  getYtAuthState,
  getYtPlaylists,
  getYtTracks,
  onBitChordEvent,
  pingBitChord,
  type BitChordPlaylist,
  type BitChordTrack,
} from '../lib/bitchord'
import { getExtPlayback, isExtensionEnv, sendExtControl } from '../lib/extMusic'
import { fetchLyrics, type LyricsData } from '../lib/lyrics'
import { extractCoverPalette, type CoverPalette } from '../lib/color'
import { hasIndicScript, toHinglish } from '../lib/translit'
import art from '../assets/album-art.jpg'

interface Track {
  title: string
  artist: string
  album: string
  dur: number
  hue?: number
  imageUrl?: string | null
}

interface LiveNowPlaying {
  active: boolean
  title?: string
  artist?: string
  album?: string
  playing?: boolean
  position?: number
  duration?: number
  imageUrl?: string | null
}

type Provider = 'yt' | 'spotify'

export const TRACKS: Track[] = [
  { title: 'Low Orbit', artist: 'Halden Rook', album: 'Quiet Machines', dur: 222, hue: 0 },
  { title: 'Paper Architecture', artist: 'Mira Sato', album: 'Grid Studies', dur: 258, hue: 28 },
  { title: 'Signal / Noise', artist: 'Field Notes', album: 'Transmissions', dur: 176, hue: -32 },
  { title: 'ambient_loop_07.wav', artist: 'Local file · 48kHz', album: 'Desktop', dur: 304, hue: 190 },
  { title: 'Night Index', artist: 'Oskar Vey', album: 'Afterhours', dur: 241, hue: 60 },
]

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const mapTracks = (items: BitChordTrack[], fallbackAlbum: string): Track[] =>
  items.map((item) => ({
    title: item.title,
    artist: item.artist || 'Unknown artist',
    album: item.album || fallbackAlbum,
    dur: Math.max(1, Math.round(item.durationMs / 1000)),
    imageUrl: item.imageUrl,
  }))

function Music({ data, width, height, update, preview }: WidgetProps) {
  const [live, setLive] = useState<LiveNowPlaying | null>(null)
  const [bcReady, setBcReady] = useState(false)
  const [ytSignedIn, setYtSignedIn] = useState(false)
  const [spSignedIn, setSpSignedIn] = useState(false)
  const [playlists, setPlaylists] = useState<BitChordPlaylist[]>([])
  const [bcTracks, setBcTracks] = useState<Track[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [seeking, setSeeking] = useState(false)
  const [lyrics, setLyrics] = useState<LyricsData | null>(null)
  const [lyricsLoading, setLyricsLoading] = useState(false)
  const [palette, setPalette] = useState<CoverPalette | null>(null)
  const musicStyle = useStore((s) => s.settings.musicStyle ?? 'classic')
  const globalBlur = useStore((s) => s.settings.musicBlur !== false)
  const globalGlow = useStore((s) => s.settings.coverGlow !== false)
  const globalTranslit = useStore((s) => !!s.settings.lyricsTranslit)
  const hinglish = data.hinglish !== undefined ? !!data.hinglish : globalTranslit
  const activeLineRef = useRef<HTMLButtonElement>(null)

  const provider: Provider = data.provider === 'spotify' ? 'spotify' : 'yt'
  const playlistId: string = data.playlistId ?? (provider === 'yt' ? 'FEmusic_liked_videos' : 'liked')

  const pollNowPlaying = useCallback(async () => {
    if (seeking) return
    try {
      if (isExtensionEnv()) {
        const extState = await getExtPlayback()
        setLive(extState?.active ? extState : null)
        if (extState?.active && typeof extState.position === 'number' && ((extState.duration ?? 0) > 0 || extState.position > 0)) {
          setPos(extState.position)
        }
        return
      }
      const res = await fetch('/api/now-playing', { cache: 'no-store' })
      if (!res.ok) return
      const json = (await res.json()) as LiveNowPlaying
      setLive(json.active ? json : null)
      if (json.active && typeof json.position === 'number' && ((json.duration ?? 0) > 0 || json.position > 0)) {
        setPos(json.position)
      }
    } catch {
      // Ignore when running outside Vite dev server
    }
  }, [seeking])

  useEffect(() => {
    if (preview) return
    pollNowPlaying()
  }, [preview, pollNowPlaying])

  useInterval(pollNowPlaying, preview ? null : 1200)

  const sendLiveControl = async (action: 'toggle' | 'next' | 'prev' | 'seek', time?: number) => {
    if (action === 'toggle') {
      setLive((prev) => (prev ? { ...prev, playing: !prev.playing } : prev))
    }
    try {
      if (isExtensionEnv()) {
        const nextState = await sendExtControl(action, time)
        if (nextState) {
          setLive(nextState)
          if (typeof nextState.position === 'number' && ((nextState.duration ?? 0) > 0 || nextState.position > 0)) {
            setPos(nextState.position)
          }
        } else {
          setTimeout(pollNowPlaying, 250)
        }
        return
      }
      if (action === 'seek') return
      await fetch('/api/now-playing/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      setTimeout(pollNowPlaying, 250)
    } catch {}
  }

  const loadTracks = useCallback(async (prov: Provider, pid: string) => {
    setLoading(true)
    try {
      const items = prov === 'yt' ? await getYtTracks(pid) : (await getSpotifyTracks(pid, 0)).items
      const mapped = mapTracks(items, prov === 'yt' ? 'YT Music' : 'Spotify')
      setBcTracks(mapped.length > 0 ? mapped : null)
    } catch {
      setBcTracks(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const syncBitChord = useCallback(
    async (refreshAuth = false, forcedProvider?: Provider) => {
      try {
        await pingBitChord()
        setBcReady(true)
        const [ytState, spState] = await Promise.all([
          getYtAuthState(refreshAuth).catch(() => null),
          getSpotifyAuthState(refreshAuth).catch(() => null),
        ])
        const ytOk = !!ytState?.signedIn
        const spOk = !!spState?.signedIn
        setYtSignedIn(ytOk)
        setSpSignedIn(spOk)

        if (!ytOk && !spOk) {
          setPlaylists([])
          setBcTracks(null)
          return
        }

        let activeProv: Provider = forcedProvider ?? provider
        if (activeProv === 'yt' && !ytOk && spOk) activeProv = 'spotify'
        if (activeProv === 'spotify' && !spOk && ytOk) activeProv = 'yt'

        const pls = activeProv === 'yt' ? await getYtPlaylists() : (await getSpotifyPlaylists(0)).items
        setPlaylists(pls)
        const fallbackId = activeProv === 'yt' ? 'FEmusic_liked_videos' : 'liked'
        const targetId = pls.some((p) => p.id === playlistId) ? playlistId : (pls[0]?.id ?? fallbackId)
        if (activeProv !== provider || targetId !== playlistId) {
          update({ provider: activeProv, playlistId: targetId, track: 0 })
        }
        await loadTracks(activeProv, targetId)
      } catch {
        setBcReady(false)
      }
    },
    [loadTracks, playlistId, provider, update],
  )

  useEffect(() => {
    if (preview) return
    syncBitChord(false)
    return onBitChordEvent((event) => {
      if (event === 'spotify.authState' || event === 'yt.authState') {
        syncBitChord(false)
      }
    })
  }, [preview, syncBitChord])

  const isLive = !!live?.active && !preview
  const tracks = bcTracks && bcTracks.length > 0 ? bcTracks : TRACKS
  const idx: number = (data.track ?? 0) % tracks.length
  const t: Track = isLive
    ? {
        title: live.title || 'Unknown track',
        artist: live.artist || 'YouTube Music',
        album: live.album || 'Now Playing',
        dur: Math.max(1, Math.round(live.duration || 180)),
        imageUrl: live.imageUrl,
      }
    : tracks[idx]

  const [localPlaying, setLocalPlaying] = useState(false)
  const playing = isLive ? !!live.playing : localPlaying
  const [pos, setPos] = useState(preview ? 84 : 0)
  const repeat: 'off' | 'all' | 'one' = data.repeat ?? 'off'

  const slim = height < 200
  const wideSplit = width >= 540 && height >= 360 && !preview
  const showLyrics = (height >= 420 || wideSplit) && !preview
  const card = (height >= 280 || wideSplit) && !showLyrics && width < height * 1.15
  const isEmpty = !preview && !isLive && !(bcTracks && bcTracks.length > 0)

  const lyricsSizeSetting = (data.lyricsSize as string | undefined) ?? 'auto'
  const autoLyricPx = Math.round(Math.min(34, Math.max(16, Math.min(width * 0.048, height * 0.04))))
  const lyricPx =
    lyricsSizeSetting === 'sm'
      ? 14
      : lyricsSizeSetting === 'md'
        ? 18
        : lyricsSizeSetting === 'lg'
          ? 23
          : lyricsSizeSetting === 'xl'
            ? 29
            : autoLyricPx

  useEffect(() => {
    if (!isLive) setPos(0)
  }, [idx, playlistId, provider, isLive])

  useEffect(() => {
    if (preview || isEmpty) return
    let cancelled = false
    extractCoverPalette(t.imageUrl).then((p) => {
      if (!cancelled) setPalette(p)
    })
    return () => {
      cancelled = true
    }
  }, [preview, isEmpty, t.imageUrl])

  useEffect(() => {
    if (!showLyrics || !t.title) return
    let cancelled = false
    setLyricsLoading(true)
    fetchLyrics(t.title, t.artist).then((res) => {
      if (cancelled) return
      setLyrics(res)
      setLyricsLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [showLyrics, t.title, t.artist])

  const activeLyricIdx =
    lyrics?.synced && lyrics.lines.length > 0
      ? lyrics.lines.reduce((acc, line, i) => (line.time <= pos + 0.35 ? i : acc), -1)
      : -1

  useEffect(() => {
    if (activeLyricIdx >= 0) {
      activeLineRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [activeLyricIdx])

  const next = (auto = false) => {
    if (isLive) return sendLiveControl('next')
    if (auto && repeat === 'one') return setPos(0)
    if (data.shuffle && tracks.length > 1) {
      let n = idx
      while (n === idx) n = Math.floor(Math.random() * tracks.length)
      return update({ track: n })
    }
    if (auto && repeat === 'off' && idx === tracks.length - 1) {
      setLocalPlaying(false)
      return setPos(0)
    }
    update({ track: (idx + 1) % tracks.length })
  }
  const prev = () => {
    if (isLive) return sendLiveControl('prev')
    return pos > 3 ? setPos(0) : update({ track: (idx - 1 + tracks.length) % tracks.length })
  }

  const tickMs = !preview ? 80 : 250
  useInterval(
    () =>
      setPos((p) => {
        const step = tickMs / 1000
        if (p + step >= t.dur) {
          if (!isLive) queueMicrotask(() => next(true))
          return t.dur
        }
        return p + step
      }),
    playing && !seeking ? tickMs : null,
  )

  const pct = Math.min(100, Math.max(0, (pos / t.dur) * 100))
  const cycleRepeat = () => update({ repeat: repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off' })

  const songSeed = `${t.title}|${t.artist}`.split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7)
  const bpm = 96 + (songSeed % 36)
  const beatPhase = playing ? (Math.sin((pos / (60 / bpm)) * Math.PI * 2) + 1) / 2 : 0
  const beat = playing ? Math.pow(beatPhase, 2) : 0

  const handleSeekPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    const el = e.currentTarget
    const calcTime = (clientX: number) => {
      const r = el.getBoundingClientRect()
      return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * t.dur
    }
    setSeeking(true)
    const initial = calcTime(e.clientX)
    setPos(initial)

    const onMove = (ev: PointerEvent) => {
      setPos(calcTime(ev.clientX))
    }
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      const finalTime = calcTime(ev.clientX)
      setPos(finalTime)
      setSeeking(false)
      if (isLive) sendLiveControl('seek', finalTime)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const seekBarEl = (
    <div
      role="slider"
      aria-label="Seek"
      aria-valuenow={Math.round(pos)}
      tabIndex={0}
      data-nodrag
      className="group/seek relative h-4 cursor-pointer touch-none"
      onPointerDown={handleSeekPointerDown}
    >
      <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/15" />
      <div
        className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-fg transition-colors duration-300"
        style={{ width: `${pct}%`, backgroundColor: palette?.accent }}
      />
      <div
        className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg transition-[transform,background-color] group-hover/seek:scale-125"
        style={{ left: `${pct}%`, backgroundColor: palette?.accent }}
      />
    </div>
  )

  const badgeEl = isLive ? null : (
    <span className="tnum font-mono text-[10px] text-faint">
      {String(idx + 1).padStart(2, '0')}/{String(tracks.length).padStart(2, '0')}
    </span>
  )

  const coverClass = slim
    ? 'size-[48px]'
    : wideSplit
      ? 'w-full max-w-[260px] mx-auto aspect-square'
      : card
        ? 'min-h-0 flex-1 aspect-square max-w-full mx-auto'
        : 'size-[72px]'

  const showGlow = globalGlow && data.coverGlow !== false
  const isVinyl = musicStyle === 'vinyl'
  const isMinimal = musicStyle === 'minimal'
  const isPoster = musicStyle === 'poster'

  const artEl = isMinimal ? null : isVinyl ? (
    <div className={cn('relative shrink-0 aspect-square', coverClass)}>
      {!preview && showGlow && (
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-4 rounded-full blur-2xl transition-[opacity,transform] duration-500"
          style={{
            background: palette?.accent ?? 'var(--color-coral)',
            opacity: playing ? 0.2 + beat * 0.1 : 0.12,
            transform: `scale(${(1 + beat * 0.04).toFixed(3)})`,
          }}
        />
      )}
      <div
        className="relative grid size-full place-items-center rounded-full border border-white/10 bg-[#121214] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.85)]"
        style={{
          backgroundImage:
            'repeating-radial-gradient(circle at center, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 5px), radial-gradient(circle at 30% 25%, rgba(255,255,255,0.08), transparent 55%)',
          animation: 'spin 9s linear infinite',
          animationPlayState: playing ? 'running' : 'paused',
        }}
      >
        <div className="relative size-[46%] overflow-hidden rounded-full border border-white/15 bg-raised shadow-inner">
          <img
            src={t.imageUrl || art}
            alt=""
            draggable={false}
            className="size-full object-cover"
            style={t.imageUrl ? undefined : { filter: `hue-rotate(${t.hue ?? 0}deg) saturate(0.9)` }}
          />
          <div className="absolute left-1/2 top-1/2 size-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#18181b] ring-1 ring-white/25" />
        </div>
      </div>
      {!slim && (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute origin-top-right transition-transform duration-500 ease-out',
            card ? 'right-1 top-1 h-[58%] w-7' : 'right-0 top-0 h-[62%] w-4',
            playing ? 'rotate-[16deg]' : '-rotate-[6deg]',
          )}
        >
          <div
            className={cn(
              'ml-auto rounded-full border border-white/15 bg-[#2a2a2d] shadow-md',
              card ? 'size-6' : 'size-3.5',
            )}
          />
          <div
            className={cn(
              'mx-auto -mt-1 rounded-full bg-gradient-to-b from-[#6e6e73] to-[#4a4a4e] shadow',
              card ? 'h-[72%] w-[3.5px]' : 'h-[66%] w-[2px]',
            )}
          />
          {card && (
            <div className="mx-auto -mt-1 flex h-4 w-2.5 flex-col justify-end rounded-[2px] bg-[#2a2a2d] pb-0.5 ring-1 ring-white/15">
              <div className="h-[2px] w-full" style={{ backgroundColor: palette?.accent ?? 'var(--color-coral)' }} />
            </div>
          )}
        </div>
      )}
    </div>
  ) : (
    <div className={cn('relative shrink-0 aspect-square', coverClass)}>
      {!preview && showGlow && (
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-4 rounded-2xl blur-2xl transition-[opacity,transform] duration-500"
          style={{
            background: palette?.accent ?? 'var(--color-coral)',
            opacity: playing ? 0.22 + beat * 0.12 : 0.14,
            transform: `scale(${(1 + beat * 0.04).toFixed(3)})`,
          }}
        />
      )}
      <div className="relative size-full overflow-hidden rounded-[6px] bg-raised shadow-[0_8px_24px_-8px_rgba(0,0,0,0.75)]">
        <img
          src={t.imageUrl || art}
          alt=""
          draggable={false}
          className={cn('size-full object-cover transition-transform duration-700', playing && 'scale-[1.03]')}
          style={t.imageUrl ? undefined : { filter: `hue-rotate(${t.hue ?? 0}deg) saturate(0.9)` }}
        />
      </div>
    </div>
  )

  if (isEmpty) {
    return (
      <div
        className={cn(
          'flex h-full items-center justify-center text-center',
          slim ? 'gap-3 px-2 text-left' : 'flex-col gap-2.5 px-3',
        )}
      >
        <div className="grid size-10 shrink-0 place-items-center rounded-[6px] border border-line bg-surface text-muted">
          <Music2 size={18} />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-medium tracking-tight text-fg">Nothing playing</div>
          <div className="mt-0.5 font-mono text-[10.5px] text-muted">Play something on YT Music or BitChord</div>
        </div>
      </div>
    )
  }

  const bgLayer = !preview && t.imageUrl && (globalBlur || isPoster) ? (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#141416]">
      <img
        src={t.imageUrl}
        alt=""
        aria-hidden
        className={cn(
          'size-full object-cover transition-opacity duration-500',
          isPoster ? 'scale-125 opacity-65 blur-2xl saturate-125' : 'scale-125 opacity-60 blur-2xl saturate-150',
        )}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isPoster
            ? 'linear-gradient(180deg, rgba(12,12,14,0.22) 0%, rgba(12,12,14,0.62) 55%, rgba(12,12,14,0.92) 100%)'
            : palette
              ? `radial-gradient(circle at 30% 15%, ${palette.tint}, transparent 65%), linear-gradient(180deg, rgba(12,12,14,0.48) 0%, rgba(12,12,14,0.68) 55%, rgba(12,12,14,0.86) 100%)`
              : 'linear-gradient(180deg, rgba(12,12,14,0.48) 0%, rgba(12,12,14,0.68) 55%, rgba(12,12,14,0.86) 100%)',
        }}
      />
    </div>
  ) : null

  const darkFgStyle = bgLayer
    ? ({
        '--color-fg': '#f1ede6',
        '--color-fg-2': '#c9c5be',
        '--color-muted': '#a19d96',
        '--color-faint': '#7a7670',
      } as React.CSSProperties)
    : undefined

  // Variation 5 (Slim): inline cover + info + controls so nothing ever clips at minimum height
  if (slim) {
    return (
      <>
        {bgLayer}
        <div className="relative z-10 flex h-full flex-col justify-between gap-1 text-fg" style={darkFgStyle}>
          <div className="flex items-center gap-2.5">
            {artEl}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium tracking-tight text-fg">{t.title}</div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] text-fg-2/80">{t.artist}</div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button aria-label="Previous" onClick={prev} className="grid size-7 place-items-center rounded text-fg-2 hover:bg-hover hover:text-fg">
                <SkipBack size={14} fill="currentColor" />
              </button>
              <button
                aria-label={playing ? 'Pause' : 'Play'}
                onClick={() => (isLive ? sendLiveControl('toggle') : setLocalPlaying(!localPlaying))}
                style={palette ? { backgroundColor: palette.accent } : undefined}
                className="grid size-8 place-items-center rounded-full bg-fg text-[#171717] transition-transform hover:scale-[1.04] active:scale-95"
              >
                {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
              </button>
              <button aria-label="Next" onClick={() => next()} className="grid size-7 place-items-center rounded text-fg-2 hover:bg-hover hover:text-fg">
                <SkipForward size={14} fill="currentColor" />
              </button>
            </div>
          </div>

          <div>
            {seekBarEl}
            <div className="tnum flex justify-between font-mono text-[9.5px] text-faint">
              <span>{fmt(pos)}</span>
              <span>-{fmt(Math.max(0, t.dur - pos))}</span>
            </div>
          </div>
        </div>
      </>
    )
  }

  const lyricsListEl = showLyrics && (
    <div
      data-scroll
      data-nodrag
      className={cn(
        'min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        wideSplit ? 'py-8' : 'my-1.5 py-5',
      )}
      style={{
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
      }}
    >
      {lyricsLoading ? (
        <div className={cn('py-4 font-mono text-[11px] text-fg-2/60', !wideSplit && 'text-center')}>Loading lyrics…</div>
      ) : lyrics && lyrics.lines.length > 0 ? (
        <div className={cn(lyricPx >= 20 ? 'space-y-4' : 'space-y-3')}>
          {lyrics.lines.map((line, i) => {
            const active = i === activeLyricIdx
            const dist = activeLyricIdx >= 0 ? Math.abs(i - activeLyricIdx) : Math.min(i, 4)
            const blurPx = !lyrics.synced || active ? 0 : Math.min(2.8, dist === 1 ? 0.35 : 0.35 + (dist - 1) * 0.65)
            const lineOpacity = !lyrics.synced ? 0.9 : active ? 1 : Math.max(0.22, 0.84 * Math.pow(0.72, dist - 1))
            return (
              <button
                key={`${i}-${line.time}`}
                type="button"
                data-nodrag
                ref={active ? activeLineRef : undefined}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  if (!lyrics.synced) return
                  setPos(line.time)
                  if (isLive) sendLiveControl('seek', line.time)
                }}
                style={{
                  fontSize: lyricPx,
                  filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                  opacity: lineOpacity,
                }}
                className={cn(
                  'block w-full leading-snug tracking-tight transition-[filter,opacity,transform] duration-300',
                  wideSplit ? 'text-left' : 'text-center',
                  lyrics.synced && 'cursor-pointer hover:!opacity-100 hover:![filter:none]',
                  active ? 'scale-[1.015] font-semibold text-fg' : 'text-fg-2',
                )}
              >
                {active && line.words.length > 0 ? (
                  <span className={cn('flex flex-wrap gap-x-[0.28em]', !wideSplit && 'justify-center')}>
                    {line.words.map((w, wi) => {
                      const span = Math.max(0.08, w.end - w.start)
                      const wp = Math.max(0, Math.min(1, (pos - w.start) / span))
                      const sweep = wp * 140 - 20
                      const lead = (sweep - 22).toFixed(1)
                      const tail = (sweep + 22).toFixed(1)
                      const mask = `linear-gradient(90deg, #000 ${lead}%, transparent ${tail}%)`
                      const singing = wp > 0 && wp < 1
                      const sung = wp >= 0.45
                      return (
                        <span
                          key={`${wi}-${w.start}`}
                          className="relative inline-block transition-[transform,filter] duration-200"
                          style={{
                            transform: singing ? 'translateY(-1.5px)' : undefined,
                            textShadow: sung
                              ? `0 0 18px ${palette?.accentBorder ?? 'rgba(255,255,255,0.55)'}, 0 0 8px rgba(255,255,255,0.32)`
                              : undefined,
                          }}
                        >
                          <span className="text-fg/40">{hinglish ? toHinglish(w.text) : w.text}</span>
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-0 text-fg"
                            style={{ maskImage: mask, WebkitMaskImage: mask }}
                          >
                            {hinglish ? toHinglish(w.text) : w.text}
                          </span>
                        </span>
                      )
                    })}
                  </span>
                ) : hinglish ? (
                  toHinglish(line.text)
                ) : (
                  line.text
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <div className={cn('py-4 font-mono text-[11px] text-fg-2/60', !wideSplit && 'text-center')}>No lyrics available for this track.</div>
      )}
    </div>
  )

  const controlsBlockEl = (
    <div className={cn(card && !isMinimal && !isPoster ? 'pt-2.5' : !showLyrics && !isPoster ? 'mt-auto pt-2.5' : 'pt-2.5')}>
      {seekBarEl}
      <div className="tnum mt-0.5 flex justify-between font-mono text-[10px] text-fg-2/65">
        <span>{fmt(pos)}</span>
        <span>-{fmt(Math.max(0, t.dur - pos))}</span>
      </div>
      <div className="mt-1 flex items-center justify-between">
        <button
          aria-label="Shuffle"
          disabled={isLive}
          onClick={() => update({ shuffle: !data.shuffle })}
          className={cn(
            'grid size-7 place-items-center rounded hover:bg-white/10 disabled:opacity-55',
            data.shuffle ? 'text-coral' : 'text-fg-2/85 hover:text-fg',
          )}
        >
          <Shuffle size={14} />
        </button>
        <div className="flex items-center gap-1">
          <button aria-label="Previous" onClick={prev} className="grid size-8 place-items-center rounded text-fg-2 hover:bg-white/10 hover:text-fg">
            <SkipBack size={16} fill="currentColor" />
          </button>
          <button
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => (isLive ? sendLiveControl('toggle') : setLocalPlaying(!localPlaying))}
            style={palette ? { backgroundColor: palette.accent } : undefined}
            className="grid size-9 place-items-center rounded-full bg-fg text-[#171717] transition-transform hover:scale-[1.04] active:scale-95"
          >
            {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
          </button>
          <button aria-label="Next" onClick={() => next()} className="grid size-8 place-items-center rounded text-fg-2 hover:bg-white/10 hover:text-fg">
            <SkipForward size={16} fill="currentColor" />
          </button>
        </div>
        <button
          aria-label={`Repeat ${repeat}`}
          disabled={isLive}
          onClick={cycleRepeat}
          className={cn(
            'grid size-7 place-items-center rounded hover:bg-white/10 disabled:opacity-55',
            repeat !== 'off' ? 'text-coral' : 'text-fg-2/85 hover:text-fg',
          )}
        >
          {repeat === 'one' ? <Repeat1 size={14} /> : <Repeat size={14} />}
        </button>
      </div>
    </div>
  )

  if (wideSplit) {
    return (
      <>
        {bgLayer}
        <div className="relative z-10 flex h-full gap-6 text-fg" style={darkFgStyle}>
          <div className="flex w-[40%] max-w-[320px] shrink-0 flex-col justify-between">
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
              {!isPoster && artEl}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[16px] font-semibold tracking-tight text-fg">{t.title}</div>
                  <div className="mt-0.5 truncate font-mono text-[11.5px] text-fg-2/80">{t.artist}</div>
                </div>
                {badgeEl}
              </div>
            </div>
            {controlsBlockEl}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            {lyrics && lyrics.lines.some((l) => hasIndicScript(l.text)) && (
              <div className="flex justify-end pb-1">
                <button
                  type="button"
                  data-nodrag
                  title="Toggle Hinglish / Romanized lyrics"
                  onClick={() => update({ hinglish: !hinglish })}
                  className={cn(
                    'rounded-[4px] border px-2 py-0.5 font-mono text-[10px] transition-colors',
                    hinglish ? 'border-coral/60 bg-coral/20 text-fg' : 'border-white/20 text-fg-2/80 hover:border-white/40 hover:text-fg',
                  )}
                >
                  {hinglish ? 'Hinglish' : 'Aa'}
                </button>
              </div>
            )}
            {lyricsListEl}
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      {bgLayer}
      <div className="relative z-10 flex h-full flex-col text-fg" style={darkFgStyle}>
      {!isLive && bcReady && !preview && (
        <div className="mb-2 flex items-center justify-between gap-1.5 text-[10px] font-mono text-muted">
          {(ytSignedIn || spSignedIn) && playlists.length > 0 ? (
            <>
              {ytSignedIn && spSignedIn && (
                <button
                  data-nodrag
                  aria-label="Switch music source"
                  onClick={() => {
                    const nextProv: Provider = provider === 'yt' ? 'spotify' : 'yt'
                    syncBitChord(false, nextProv)
                  }}
                  className="shrink-0 rounded-[4px] border border-line bg-surface px-1.5 py-0.5 text-[9.5px] uppercase text-coral hover:border-line-strong"
                >
                  {provider === 'yt' ? 'YT' : 'SP'}
                </button>
              )}
              <select
                data-nodrag
                aria-label="BitChord playlist"
                value={playlistId}
                onChange={(e) => {
                  const nextId = e.target.value
                  update({ playlistId: nextId, track: 0 })
                  loadTracks(provider, nextId)
                }}
                className="min-w-0 flex-1 truncate rounded-[4px] border border-line bg-surface px-1.5 py-0.5 text-[10px] text-fg-2 outline-none hover:border-line-strong"
              >
                {playlists.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className="truncate text-faint">BitChord: sign in to YT Music or Spotify in Firefox</span>
          )}
          <button
            data-nodrag
            aria-label="Refresh BitChord"
            onClick={() => syncBitChord(true)}
            className="grid size-5 shrink-0 place-items-center rounded text-muted hover:bg-hover hover:text-fg"
          >
            <RefreshCw size={11} className={cn(loading && 'animate-spin')} />
          </button>
        </div>
      )}

      <div className={cn('flex gap-3', card && !isMinimal && !isPoster ? 'min-h-0 flex-1 flex-col' : 'items-center', isPoster && !showLyrics && 'mt-auto')}>
        {!isPoster && artEl}
        <div className={cn('flex min-w-0 items-start justify-between gap-2', (!card || isMinimal || isPoster) && 'flex-1')}>
          <div className="min-w-0">
            <div className={cn('truncate font-medium tracking-tight text-fg', isMinimal ? 'text-[17px]' : 'text-[14px]')}>{t.title}</div>
            <div className="mt-0.5 truncate font-mono text-[11px] text-fg-2/80">{t.artist}</div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            {showLyrics && lyrics && lyrics.lines.some((l) => hasIndicScript(l.text)) && (
              <button
                type="button"
                data-nodrag
                title="Toggle Hinglish / Romanized lyrics"
                onClick={() => update({ hinglish: !hinglish })}
                className={cn(
                  'rounded-[4px] border px-1.5 py-0.5 font-mono text-[9.5px] transition-colors',
                  hinglish ? 'border-coral/60 bg-coral/20 text-fg' : 'border-white/20 text-fg-2/80 hover:border-white/40 hover:text-fg',
                )}
              >
                {hinglish ? 'Hinglish' : 'Aa'}
              </button>
            )}
            {badgeEl}
          </div>
        </div>
      </div>

      {lyricsListEl}
      {controlsBlockEl}
      </div>
    </>
  )
}
export default memo(Music)
