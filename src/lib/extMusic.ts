export interface ExtPlayback {
  active: boolean
  title?: string
  artist?: string
  album?: string
  playing?: boolean
  position?: number
  duration?: number
  imageUrl?: string | null
}

export interface ExtYouTubeItem {
  videoId: string
  title: string
  channel: string
  duration?: string
  thumbnail?: string
}

export interface ExtYouTubeState {
  active: boolean
  videoId?: string
  title?: string
  channel?: string
  currentTime?: number
  duration?: number
  paused?: boolean
  upNext?: ExtYouTubeItem[]
}

interface ExtTab {
  id?: number
  audible?: boolean
  active?: boolean
}

interface ExtApi {
  tabs: {
    query: (info: { url: string[] }) => Promise<ExtTab[]>
    sendMessage: (tabId: number, msg: unknown) => Promise<ExtPlayback | undefined>
  }
}

const MUSIC_URLS = ['https://music.youtube.com/*', 'https://bitchord.in/*', 'https://bitchord-8bw.pages.dev/*']

function getExtApi(): ExtApi | null {
  const g = globalThis as unknown as { browser?: ExtApi; chrome?: ExtApi }
  if (g.browser?.tabs?.query) return g.browser
  if (g.chrome?.tabs?.query) return g.chrome
  return null
}

export const isExtensionEnv = (): boolean => getExtApi() !== null

async function pickMusicTab(ext: ExtApi): Promise<number | null> {
  const tabs = await ext.tabs.query({ url: MUSIC_URLS })
  if (!tabs.length) return null
  const preferred = tabs.find((t) => t.audible) ?? tabs.find((t) => t.active) ?? tabs[0]
  return typeof preferred?.id === 'number' ? preferred.id : null
}

export async function getExtPlayback(): Promise<ExtPlayback | null> {
  const ext = getExtApi()
  if (!ext) return null
  try {
    const tabId = await pickMusicTab(ext)
    if (tabId === null) return null
    const res = await ext.tabs.sendMessage(tabId, { type: 'dotspace:get-playback' })
    return res?.active ? res : null
  } catch {
    return null
  }
}

export async function getExtYouTube(): Promise<ExtYouTubeState | null> {
  const ext = getExtApi()
  if (!ext) return null
  try {
    const tabs = await ext.tabs.query({ url: ['https://www.youtube.com/watch*'] })
    if (!tabs.length) return null
    const preferred = tabs.find((t) => t.audible) ?? tabs.find((t) => t.active) ?? tabs[0]
    if (typeof preferred?.id !== 'number') return null
    const res = (await ext.tabs.sendMessage(preferred.id, { type: 'dotspace:get-youtube' })) as unknown as ExtYouTubeState | undefined
    return res?.active ? res : null
  } catch {
    return null
  }
}

export async function sendExtControl(
  action: 'toggle' | 'next' | 'prev' | 'seek',
  time?: number,
): Promise<ExtPlayback | null> {
  const ext = getExtApi()
  if (!ext) return null
  try {
    const tabId = await pickMusicTab(ext)
    if (tabId === null) return null
    const res = await ext.tabs.sendMessage(tabId, { type: 'dotspace:control', action, time })
    return res?.active ? res : null
  } catch {
    return null
  }
}
