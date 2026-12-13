export interface LyricWord {
  text: string
  start: number
  end: number
}

export interface LyricLine {
  time: number
  endTime: number
  text: string
  words: LyricWord[]
}

export interface LyricsData {
  synced: boolean
  lines: LyricLine[]
}

const cache = new Map<string, LyricsData | null>()

function parseClock(m: string, s: string, frac?: string): number {
  return Number(m) * 60 + Number(s) + (frac ? Number(`0.${frac}`) : 0)
}

function buildEvenWords(text: string, start: number, end: number): LyricWord[] {
  const tokens = text.split(/\s+/).filter(Boolean)
  if (!tokens.length) return []
  // Finish sweeping across words at 82% of the line window so the final word completes before the next line starts
  const dur = Math.max(0.45, (end - start) * 0.82)
  const totalChars = tokens.reduce((acc, w) => acc + Math.max(1, w.length), 0)
  let cursor = start
  return tokens.map((w) => {
    const share = (Math.max(1, w.length) / totalChars) * dur
    const word: LyricWord = { text: w, start: cursor, end: cursor + share }
    cursor += share
    return word
  })
}

function parseEnhancedWords(rawBody: string, lineStart: number, lineEnd: number): { text: string; words: LyricWord[] } {
  const tagRe = /<(\d+):(\d{2})(?:\.(\d+))?>/g
  if (!tagRe.test(rawBody)) {
    const text = rawBody.trim()
    return { text, words: buildEvenWords(text, lineStart, lineEnd) }
  }
  tagRe.lastIndex = 0
  const parts: Array<{ time: number; text: string }> = []
  let lastIdx = 0
  let lastTime = lineStart
  let match: RegExpExecArray | null

  while ((match = tagRe.exec(rawBody)) !== null) {
    const chunk = rawBody.slice(lastIdx, match.index).trim()
    if (chunk) parts.push({ time: lastTime, text: chunk })
    lastTime = parseClock(match[1], match[2], match[3])
    lastIdx = tagRe.lastIndex
  }
  const tail = rawBody.slice(lastIdx).trim()
  if (tail) parts.push({ time: lastTime, text: tail })

  const words: LyricWord[] = []
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    const nextT = i + 1 < parts.length ? parts[i + 1].time : Math.max(p.time + 0.4, lineEnd)
    const sub = buildEvenWords(p.text, p.time, nextT)
    words.push(...sub)
  }
  return { text: words.map((w) => w.text).join(' '), words }
}

function parseLrc(lrc: string): LyricLine[] {
  const rawLines: Array<{ time: number; body: string }> = []
  for (const raw of lrc.split(/\r?\n/)) {
    const match = raw.match(/^\[(\d+):(\d{2})(?:\.(\d+))?\]\s*(.*)$/)
    if (!match) continue
    const body = match[4].trim()
    if (!body) continue
    rawLines.push({ time: parseClock(match[1], match[2], match[3]), body })
  }

  return rawLines.map((item, i) => {
    const nextTime = i + 1 < rawLines.length ? rawLines[i + 1].time : item.time + 4
    const endTime = Math.max(item.time + 0.8, Math.min(nextTime, item.time + 8))
    const { text, words } = parseEnhancedWords(item.body, item.time, endTime)
    return { time: item.time, endTime, text, words }
  })
}

function parsePlain(plain: string): LyricLine[] {
  return plain
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text) => ({ time: 0, endTime: 0, text, words: [] }))
}

function toLyricsData(item: { syncedLyrics?: string | null; plainLyrics?: string | null } | null): LyricsData | null {
  if (!item) return null
  if (item.syncedLyrics) {
    const lines = parseLrc(item.syncedLyrics)
    if (lines.length) return { synced: true, lines }
  }
  if (item.plainLyrics) {
    const lines = parsePlain(item.plainLyrics)
    if (lines.length) return { synced: false, lines }
  }
  return null
}

export async function fetchLyrics(title: string, artist: string): Promise<LyricsData | null> {
  const cleanTitle = title.replace(/\s*\(.*?\)\s*|\s*\[.*?\]\s*/g, ' ').trim() || title.trim()
  const primaryArtist = artist.split(/,|&|\band\b|feat\.?|ft\.?/i)[0]?.trim() || artist.trim()
  const key = `${cleanTitle.toLowerCase()}|${primaryArtist.toLowerCase()}`
  if (cache.has(key)) return cache.get(key) ?? null

  try {
    const q = new URLSearchParams({ track_name: cleanTitle, artist_name: primaryArtist })
    const res = await fetch(`https://lrclib.net/api/get?${q.toString()}`)
    if (res.ok) {
      const data = toLyricsData(await res.json())
      if (data) {
        cache.set(key, data)
        return data
      }
    }
    const searchRes = await fetch(
      `https://lrclib.net/api/search?${new URLSearchParams({ q: `${cleanTitle} ${primaryArtist}` }).toString()}`,
    )
    if (searchRes.ok) {
      const list = (await searchRes.json()) as Array<{ syncedLyrics?: string | null; plainLyrics?: string | null }>
      const match = list.find((x) => x.syncedLyrics) ?? list[0] ?? null
      const data = toLyricsData(match)
      cache.set(key, data)
      return data
    }
  } catch {
    // Network or offline
  }
  cache.set(key, null)
  return null
}
