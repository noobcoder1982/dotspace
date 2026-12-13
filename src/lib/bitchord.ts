const CHANNEL = 'bitchord-bridge'
const PROTOCOL = 1

export interface BitChordPing {
  version: string
  protocol: number
  browser: string
  capabilities: string[]
}

export interface BitChordSpotifyAuthState {
  browserSignedIn: boolean
  connected: boolean
  signedIn: boolean
  user: { name: string; avatarUrl: string | null } | null
  problem: string | null
}

export interface BitChordPlaylist {
  id: string
  name: string
  owner: string | null
  imageUrl: string | null
}

export interface BitChordTrack {
  id: string
  title: string
  artist: string
  album: string | null
  durationMs: number
  imageUrl: string | null
}

export interface BitChordYtAuthState {
  browserSignedIn: boolean
  connected: boolean
  signedIn: boolean
  problem: string | null
  active: { id: string; name: string; handle: string | null; avatarUrl: string | null } | null
}

interface BridgeResponse<T> {
  channel: string
  protocol: number
  direction: 'to-page'
  id: string
  ok: boolean
  result?: T
  error?: { code: string; message: string }
}

interface BridgeEvent {
  channel: string
  direction: 'event'
  payload: { event: string; data: unknown }
}

function callBridge<T>(method: string, params: Record<string, unknown> = {}, timeoutMs = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = `dotspace_${Math.random().toString(36).slice(2)}_${Date.now()}`
    let timer = 0

    const cleanup = () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('message', onMessage)
    }

    const onMessage = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin) return
      const msg = e.data as BridgeResponse<T> | null
      if (!msg || msg.channel !== CHANNEL || msg.direction !== 'to-page' || msg.id !== id) return
      cleanup()
      if (msg.ok) {
        resolve(msg.result as T)
      } else {
        reject(new Error(msg.error?.message || `BitChord error (${msg.error?.code || 'unknown'})`))
      }
    }

    window.addEventListener('message', onMessage)
    timer = window.setTimeout(() => {
      cleanup()
      reject(new Error('BitChord bridge timeout'))
    }, timeoutMs)

    window.postMessage(
      {
        channel: CHANNEL,
        protocol: PROTOCOL,
        direction: 'to-extension',
        id,
        method,
        params,
      },
      window.location.origin,
    )
  })
}

export const pingBitChord = (timeoutMs = 500) => callBridge<BitChordPing>('ping', {}, timeoutMs)

export const getSpotifyAuthState = (refresh = false) =>
  callBridge<BitChordSpotifyAuthState>('spotify.authState', { refresh })

export const getSpotifyPlaylists = (offset = 0) =>
  callBridge<{ items: BitChordPlaylist[]; total: number }>('spotify.playlists', { offset })

export const getSpotifyTracks = (playlistId: string, offset = 0) =>
  callBridge<{ items: BitChordTrack[]; total: number }>('spotify.tracks', { playlistId, offset })

export const searchSpotifyTracks = (query: string) =>
  callBridge<BitChordTrack[]>('spotify.searchTracks', { query })

export const getYtAuthState = (refresh = false) =>
  callBridge<BitChordYtAuthState>('yt.authState', { refresh })

interface YtFetchResult {
  status: number
  headers: Record<string, string>
  url: string
  bodyEncoding: 'text' | 'base64'
  body: string
}

const YT_CONTEXT = {
  client: {
    clientName: 'WEB_REMIX',
    clientVersion: '1.20241118.01.00',
  },
}

export async function ytBrowse<T = unknown>(browseId: string): Promise<T> {
  const res = await callBridge<YtFetchResult>('yt.fetch', {
    url: 'https://music.youtube.com/youtubei/v1/browse',
    method: 'POST',
    auth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ context: YT_CONTEXT, browseId }),
  })
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`YT Music browse failed (${res.status})`)
  }
  return JSON.parse(res.body) as T
}

function parseDurationMs(text: string | undefined): number {
  if (!text) return 210_000
  const parts = text.trim().split(':').map(Number)
  if (parts.some((n) => Number.isNaN(n))) return 210_000
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000
  if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000
  return 210_000
}

function collectRenderers(node: unknown, key: string, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const item of node) collectRenderers(item, key, out)
    return out
  }
  const rec = node as Record<string, unknown>
  if (rec[key] && typeof rec[key] === 'object') {
    out.push(rec[key] as Record<string, unknown>)
  }
  for (const v of Object.values(rec)) collectRenderers(v, key, out)
  return out
}

function runsText(obj: unknown): string {
  const runs = (obj as { runs?: Array<{ text?: string }> } | undefined)?.runs
  return Array.isArray(runs) ? runs.map((r) => r.text ?? '').join('').trim() : ''
}

function pickThumb(obj: unknown): string | null {
  const thumbs = (obj as { musicThumbnailRenderer?: { thumbnail?: { thumbnails?: Array<{ url?: string }> } } } | undefined)
    ?.musicThumbnailRenderer?.thumbnail?.thumbnails
  if (!Array.isArray(thumbs) || !thumbs.length) return null
  return thumbs[thumbs.length - 1]?.url ?? thumbs[0]?.url ?? null
}

export async function getYtPlaylists(): Promise<BitChordPlaylist[]> {
  const data = await ytBrowse('FEmusic_liked_playlists')
  const cards = collectRenderers(data, 'musicTwoRowItemRenderer')
  const items: BitChordPlaylist[] = [
    { id: 'FEmusic_liked_videos', name: 'YT Liked Music', owner: null, imageUrl: null },
    { id: 'FEmusic_history', name: 'YT History', owner: null, imageUrl: null },
  ]
  const seen = new Set(items.map((i) => i.id))
  for (const c of cards) {
    const browseId = (c.navigationEndpoint as { browseEndpoint?: { browseId?: string } } | undefined)?.browseEndpoint?.browseId
    const title = runsText(c.title)
    if (!browseId || !title || seen.has(browseId)) continue
    seen.add(browseId)
    items.push({ id: browseId, name: title, owner: runsText(c.subtitle) || null, imageUrl: pickThumb(c.thumbnailRenderer) })
  }
  return items
}

export async function getYtTracks(browseId = 'FEmusic_liked_videos'): Promise<BitChordTrack[]> {
  const data = await ytBrowse(browseId)
  const rows = collectRenderers(data, 'musicResponsiveListItemRenderer')
  const tracks: BitChordTrack[] = []
  for (const r of rows) {
    const cols = (r.flexColumns as Array<{ musicResponsiveListItemFlexColumnRenderer?: { text?: unknown } }> | undefined) ?? []
    const title = runsText(cols[0]?.musicResponsiveListItemFlexColumnRenderer?.text)
    if (!title) continue
    const subtitle = runsText(cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text)
    const parts = subtitle.split('•').map((s) => s.trim()).filter(Boolean)
    const artist = parts[0] || 'YouTube Music'
    const album = parts[1] || null
    const fixedCols = (r.fixedColumns as Array<{ musicResponsiveListItemFixedColumnRenderer?: { text?: unknown } }> | undefined) ?? []
    const durText = runsText(fixedCols[0]?.musicResponsiveListItemFixedColumnRenderer?.text) || parts.find((p) => /^\d+:\d{2}(:\d{2})?$/.test(p))
    const videoId =
      (r.playlistItemData as { videoId?: string } | undefined)?.videoId ||
      (r.overlay as { musicItemThumbnailOverlayRenderer?: { content?: { musicPlayButtonRenderer?: { playNavigationEndpoint?: { watchEndpoint?: { videoId?: string } } } } } } | undefined)
        ?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId ||
      title
    tracks.push({
      id: videoId,
      title,
      artist,
      album,
      durationMs: parseDurationMs(durText),
      imageUrl: pickThumb(r.thumbnail),
    })
  }
  return tracks
}

export function onBitChordEvent(handler: (event: string, data: unknown) => void): () => void {
  const onMessage = (e: MessageEvent) => {
    if (e.source !== window || e.origin !== window.location.origin) return
    const msg = e.data as BridgeEvent | null
    if (!msg || msg.channel !== CHANNEL || msg.direction !== 'event' || !msg.payload) return
    handler(msg.payload.event, msg.payload.data)
  }
  window.addEventListener('message', onMessage)
  return () => window.removeEventListener('message', onMessage)
}
