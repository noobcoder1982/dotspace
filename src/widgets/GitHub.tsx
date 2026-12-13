import { memo } from 'react'
import type { WidgetProps } from './types'
import { relTime } from '../lib/util'
import { useNow } from '../lib/hooks'

const MIN = 60_000
const boot = Date.now()

interface Repo {
  owner: string
  name: string
  visibility: 'Public' | 'Private'
  updated: number
  stats: [string, string][]
  feed: { sha: string; msg: string; branch?: string; author: string; at: number; kind?: 'merge' | 'tag' }[]
}

const REPOS: Record<string, Repo> = {
  'dotspace-labs/dotspace': {
    owner: 'dotspace-labs',
    name: 'dotspace',
    visibility: 'Public',
    updated: boot - 12 * MIN,
    stats: [['Commits', '1,284'], ['PRs', '12'], ['Issues', '37'], ['Stars', '2.4k']],
    feed: [
      { sha: 'a3f9c21', msg: 'feat(canvas): alignment guides for multi-select', branch: 'feat/guides', author: 'avachen', at: boot - 12 * MIN },
      { sha: '7be0d44', msg: 'fix: resize handles drift at 50% zoom', branch: 'main', author: 'jkoval', at: boot - 48 * MIN },
      { sha: 'c19e7a0', msg: 'Merge pull request #412 from widget-library', branch: 'main', author: 'avachen', at: boot - 3 * 60 * MIN, kind: 'merge' },
      { sha: '5d2b8f3', msg: 'perf: memoise widget bodies during drag', branch: 'perf/drag', author: 'rnakamura', at: boot - 6 * 60 * MIN },
      { sha: 'e04a6b9', msg: 'chore(release): v0.9.0', author: 'release-bot', at: boot - 26 * 60 * MIN, kind: 'tag' },
      { sha: '91fd3ce', msg: 'docs: extension manifest v3 notes', branch: 'docs', author: 'jkoval', at: boot - 31 * 60 * MIN },
      { sha: '3aa7e52', msg: 'feat(store): per-workspace undo history', branch: 'main', author: 'avachen', at: boot - 2 * 24 * 60 * MIN },
    ],
  },
  'dotspace-labs/canvas-kit': {
    owner: 'dotspace-labs',
    name: 'canvas-kit',
    visibility: 'Private',
    updated: boot - 2 * 60 * MIN,
    stats: [['Commits', '642'], ['PRs', '4'], ['Issues', '9'], ['Stars', '118']],
    feed: [
      { sha: 'f71c0a2', msg: 'feat: pointer capture helper for drag sessions', branch: 'main', author: 'rnakamura', at: boot - 2 * 60 * MIN },
      { sha: '0b4e913', msg: 'test: snapping edge cases near origin', branch: 'test/snap', author: 'jkoval', at: boot - 9 * 60 * MIN },
      { sha: '6cd2f88', msg: 'refactor: split viewport math into pure fns', branch: 'main', author: 'rnakamura', at: boot - 28 * 60 * MIN },
      { sha: 'aa91d07', msg: 'fix: wheel zoom anchor on HiDPI displays', branch: 'main', author: 'avachen', at: boot - 3 * 24 * 60 * MIN },
    ],
  },
  'avachen/thesis-notes': {
    owner: 'avachen',
    name: 'thesis-notes',
    visibility: 'Private',
    updated: boot - 5 * 60 * MIN,
    stats: [['Commits', '211'], ['PRs', '0'], ['Issues', '3'], ['Stars', '2']],
    feed: [
      { sha: '2e8b1f4', msg: 'ch4: spinothalamic tract diagrams', branch: 'draft', author: 'avachen', at: boot - 5 * 60 * MIN },
      { sha: 'd90c7a3', msg: 'refs: add Kandel 6th ed. citations', branch: 'draft', author: 'avachen', at: boot - 22 * 60 * MIN },
      { sha: '4f1a2bb', msg: 'fix typos in abstract', branch: 'main', author: 'avachen', at: boot - 4 * 24 * 60 * MIN },
    ],
  },
}

function Identicon({ seed }: { seed: string }) {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const cells = Array.from({ length: 15 }, (_, i) => (h >> i) & 1)
  return (
    <svg viewBox="0 0 5 5" className="size-full" shapeRendering="crispEdges">
      <rect width="5" height="5" fill="#2a2733" />
      {cells.map((on, i) => {
        if (!on) return null
        const x = Math.floor(i / 5)
        const y = i % 5
        return (
          <g key={i} fill="#8e86c8">
            <rect x={x} y={y} width="1" height="1" />
            <rect x={4 - x} y={y} width="1" height="1" />
          </g>
        )
      })}
    </svg>
  )
}

function GitHub({ data, height }: WidgetProps) {
  useNow(30_000)
  const repo = REPOS[data.repo] ?? REPOS['dotspace-labs/dotspace']
  const showFeed = height >= 300
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3">
        <div className="size-9 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-line">
          <Identicon seed={repo.owner} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-mono text-[11px] text-muted">{repo.owner} /</div>
          <div className="truncate text-[14px] font-medium tracking-tight text-fg">{repo.name}</div>
        </div>
        <div className="shrink-0 text-right">
          <span className="rounded-[3px] border border-line-strong px-1.5 py-[1px] font-mono text-[9.5px] uppercase tracking-wider text-fg-2">
            {repo.visibility}
          </span>
          <div className="mt-1 font-mono text-[10px] text-faint">upd. {relTime(repo.updated)}</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 border-y border-line">
        {repo.stats.map(([k, v], i) => (
          <div key={k} className={i ? 'border-l border-line py-2.5 pl-2.5' : 'py-2.5'}>
            <div className="tnum text-[16px] font-medium leading-none tracking-tight text-fg">{v}</div>
            <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-wider text-faint">{k}</div>
          </div>
        ))}
      </div>

      {showFeed && (
        <>
          <div className="mb-2 mt-4 flex items-center justify-between">
            <span className="label">Activity</span>
            <span className="font-mono text-[10px] text-faint">{repo.feed.length} events</span>
          </div>
          <div data-scroll className="scroll-thin relative -mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
            <div className="absolute bottom-2 left-[4px] top-2 w-px bg-line" />
            {repo.feed.map((c) => (
              <div key={c.sha} className="relative flex gap-3 py-1.5 pl-0">
                <span
                  className={
                    'relative z-10 mt-[5px] size-[9px] shrink-0 rounded-full border-2 border-surface ' +
                    (c.kind === 'merge' ? 'bg-violet' : c.kind === 'tag' ? 'bg-coral' : 'bg-line-strong')
                  }
                />
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-[12px] leading-snug text-fg-2">{c.msg}</div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-faint">
                    <span className="text-muted">{c.sha}</span>
                    {c.branch && <span className="truncate rounded-[3px] bg-raised px-1 py-px text-fg-2/80">{c.branch}</span>}
                    <span className="ml-auto shrink-0">{relTime(c.at)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
export default memo(GitHub)
