import { useState } from 'react'
import { X } from 'lucide-react'
import { useStore, active } from '../store'
import { Modal, Toggle } from './ui'
import type { FontPreset, GridPattern, LayoutMode, MusicStyle, ThemeMode } from '../types'
import { clearAll } from '../lib/persist'
import { checkForUpdates, CURRENT_VERSION, type UpdateCheckResult } from '../lib/updates'
import { pickImage } from '../lib/image'
import { cn } from '../lib/util'

type Tab = 'Appearance' | 'Music' | 'Canvas' | 'Layout' | 'Data'

const ACCENTS = [
  { name: 'Coral', hex: '#dc7a63' },
  { name: 'Violet', hex: '#8e86c8' },
  { name: 'Sky', hex: '#5b9bd5' },
  { name: 'Emerald', hex: '#79b98c' },
  { name: 'Amber', hex: '#d6a650' },
  { name: 'Rose', hex: '#d8667a' },
]

export default function SettingsModal() {
  const [tab, setTab] = useState<Tab>('Appearance')
  const [confirm, setConfirm] = useState(false)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | 'error' | null>(null)
  const settings = useStore((s) => s.settings)
  const wsName = useStore((s) => active(s).name)
  const s = useStore.getState()
  const close = () => s.setModal(null)

  const exportJson = () => {
    const st = useStore.getState()
    const blob = new Blob([JSON.stringify({ workspaces: st.workspaces, order: st.order }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'dotspace-layout.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const chooseBg = async () => {
    const img = await pickImage()
    if (img?.src) s.setSettings({ bgImage: img.src })
  }

  const Row = ({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between gap-6 border-b border-line py-3.5 last:border-0">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-fg">{title}</div>
        <div className="mt-0.5 text-[11.5px] leading-snug text-muted">{desc}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )

  const pattern: GridPattern = settings.bgPattern ?? 'dots'
  const theme: ThemeMode = settings.theme ?? 'dark'
  const accent = settings.accent ?? '#dc7a63'
  const dotSize = settings.dotSize ?? 1
  const gridThickness = settings.gridThickness ?? 1
  const bgBlur = settings.bgBlur ?? 0
  const layoutMode: LayoutMode = settings.layoutMode ?? 'semi'

  return (
    <Modal onClose={close} label="Settings" className="flex h-[min(560px,88vh)] w-[min(780px,94vw)]">
      <div className="flex w-[184px] shrink-0 flex-col border-r border-line p-2.5">
        <div className="px-2.5 pb-3 pt-2 text-[14px] font-medium">Settings</div>
        <div className="space-y-0.5">
          {(['Appearance', 'Music', 'Canvas', 'Layout', 'Data'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'flex h-8 w-full items-center rounded-[5px] px-2.5 text-[12.5px] transition-colors',
                tab === t ? 'bg-raised font-medium text-fg' : 'text-muted hover:bg-surface hover:text-fg',
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="label mt-auto px-2.5 pb-1 !text-[9.5px] !text-faint">v{CURRENT_VERSION} · extension</div>
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <button aria-label="Close" onClick={close} className="absolute right-3 top-3 grid size-8 place-items-center rounded text-muted hover:bg-hover hover:text-fg">
          <X size={15} />
        </button>
        <div className="scroll-thin flex-1 overflow-y-auto px-6 pb-6 pt-5">
          <div className="label mb-2">{tab}</div>

          {tab === 'Appearance' && (
            <>
              <Row title="Theme" desc="Switch between dark and light workspace surfaces.">
                <div className="flex gap-1">
                  {(['dark', 'light'] as ThemeMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => s.setSettings({ theme: m })}
                      className={cn(
                        'h-7 rounded-[4px] border px-3 text-[11.5px] capitalize transition-colors',
                        theme === m ? 'border-coral/60 bg-coral-soft text-fg' : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </Row>

              <Row title="Accent color" desc="Highlight color for active tools, badges and controls.">
                <div className="flex items-center gap-1.5">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.hex}
                      title={a.name}
                      aria-label={a.name}
                      onClick={() => s.setSettings({ accent: a.hex })}
                      className={cn(
                        'size-6 rounded-full border-2 transition-transform hover:scale-110',
                        accent.toLowerCase() === a.hex ? 'border-fg scale-110' : 'border-transparent',
                      )}
                      style={{ backgroundColor: a.hex }}
                    />
                  ))}
                </div>
              </Row>

              <Row title="Font" desc="Choose the interface typeface (Windows default is Segoe UI).">
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'windows', label: 'Windows' },
                      { id: 'geist', label: 'Geist' },
                      { id: 'inter', label: 'Inter' },
                      { id: 'mono', label: 'Mono' },
                    ] as Array<{ id: FontPreset; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => s.setSettings({ font: f.id })}
                      className={cn(
                        'h-7 rounded-[4px] border px-2 text-[11px] transition-colors',
                        (settings.font ?? 'windows') === f.id ? 'border-coral/60 text-fg' : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </Row>

              <Row title="Background image" desc="Set a custom wallpaper behind the canvas.">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={chooseBg}
                    className="h-7 rounded-[4px] border border-line-strong px-2.5 text-[11.5px] text-fg-2 hover:text-fg"
                  >
                    {settings.bgImage ? 'Change' : 'Choose'}
                  </button>
                  {settings.bgImage && (
                    <button
                      onClick={() => s.setSettings({ bgImage: '' })}
                      className="h-7 rounded-[4px] border border-bad/40 px-2 text-[11.5px] text-bad hover:bg-bad/10"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </Row>

              {settings.bgImage && (
                <Row title="Background blur" desc={`Soften the custom wallpaper (${bgBlur}px).`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={bgBlur}
                      onChange={(e) => s.setSettings({ bgBlur: Number(e.target.value) })}
                      className="w-28 accent-coral"
                    />
                    <span className="tnum w-9 text-right font-mono text-[11px] text-muted">{bgBlur}px</span>
                  </div>
                </Row>
              )}
            </>
          )}

          {tab === 'Music' && (
            <>
              <p className="mb-3 text-[12px] text-muted">Choose a player style and customize lyrics & cover effects.</p>
              <div className="mb-4 grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'classic', name: 'Classic', desc: 'Square cover with adaptive ambient blur.' },
                    { id: 'vinyl', name: 'Vinyl Turntable', desc: 'Spinning grooved disc with animated tonearm.' },
                    { id: 'minimal', name: 'Minimal Type', desc: 'Clean typography-first layout without cover art.' },
                    { id: 'poster', name: 'Poster Glass', desc: 'Full-bleed cover backdrop with bottom controls.' },
                  ] as Array<{ id: MusicStyle; name: string; desc: string }>
                ).map((opt) => {
                  const activeStyle = (settings.musicStyle ?? 'classic') === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => s.setSettings({ musicStyle: opt.id })}
                      className={cn(
                        'flex flex-col rounded-[8px] border p-2.5 text-left transition-colors',
                        activeStyle ? 'border-coral/70 bg-coral-soft' : 'border-line bg-surface/50 hover:border-line-strong',
                      )}
                    >
                      <div className="mb-2.5 grid h-16 w-full place-items-center rounded-[5px] border border-line bg-canvas">
                        {opt.id === 'classic' && (
                          <div className="size-10 rounded-[4px] border border-white/15 bg-gradient-to-br from-coral/40 via-raised to-surface shadow" />
                        )}
                        {opt.id === 'vinyl' && (
                          <div className="relative grid size-11 place-items-center rounded-full border border-white/15 bg-[#121214] shadow">
                            <div className="size-5 rounded-full border border-white/15 bg-coral/45" />
                            <div className="absolute size-1 rounded-full bg-bg" />
                          </div>
                        )}
                        {opt.id === 'minimal' && (
                          <div className="flex w-20 flex-col gap-1.5">
                            <div className="h-2 w-14 rounded-full bg-fg/70" />
                            <div className="h-1.5 w-10 rounded-full bg-muted/50" />
                            <div className="mt-1 h-1 w-full rounded-full bg-coral/70" />
                          </div>
                        )}
                        {opt.id === 'poster' && (
                          <div className="relative h-11 w-16 overflow-hidden rounded-[4px] border border-white/15 bg-gradient-to-b from-coral/45 to-[#121214]">
                            <div className="absolute inset-x-1.5 bottom-1.5 h-2 rounded-full bg-white/75" />
                          </div>
                        )}
                      </div>
                      <div className="text-[12.5px] font-medium text-fg">{opt.name}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-muted">{opt.desc}</div>
                    </button>
                  )
                })}
              </div>

              <Row title="Ambient cover backdrop" desc="Render a darkened blurred version of the album art behind the widget.">
                <Toggle
                  on={settings.musicBlur !== false}
                  onChange={(v) => s.setSettings({ musicBlur: v })}
                  label="Ambient cover backdrop"
                />
              </Row>
              <Row title="Album cover glow" desc="Soft color-matched halo behind the album art while playing.">
                <Toggle
                  on={settings.coverGlow !== false}
                  onChange={(v) => s.setSettings({ coverGlow: v })}
                  label="Album cover glow"
                />
              </Row>
              <Row title="Romanized / Hinglish lyrics" desc="Automatically transliterate Hindi & Punjabi lyrics into Latin script.">
                <Toggle
                  on={!!settings.lyricsTranslit}
                  onChange={(v) => s.setSettings({ lyricsTranslit: v })}
                  label="Romanized / Hinglish lyrics"
                />
              </Row>
            </>
          )}

          {tab === 'Canvas' && (
            <>
              <Row title="Canvas pattern" desc="Choose dots, gridlines, or a clean blank background.">
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'dots', label: 'Dots' },
                      { id: 'grid', label: 'Gridlines' },
                      { id: 'none', label: 'Off' },
                    ] as Array<{ id: GridPattern; label: string }>
                  ).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => s.setSettings({ bgPattern: p.id })}
                      className={cn(
                        'h-7 rounded-[4px] border px-2.5 text-[11px] transition-colors',
                        pattern === p.id ? 'border-coral/60 text-fg' : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </Row>

              {pattern === 'dots' && (
                <Row title="Dot size" desc="Adjust dot radius or slide to 0 to hide dots.">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min={0}
                      max={2.5}
                      step={0.1}
                      value={dotSize}
                      onChange={(e) => s.setSettings({ dotSize: Number(e.target.value) })}
                      className="w-28 accent-coral"
                    />
                    <span className="tnum w-9 text-right font-mono text-[11px] text-muted">
                      {dotSize === 0 ? 'Off' : `${dotSize.toFixed(1)}px`}
                    </span>
                  </div>
                </Row>
              )}

              {pattern === 'grid' && (
                <Row title="Gridline weight" desc="Adjust the thickness of canvas gridlines.">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min={0.5}
                      max={2.5}
                      step={0.25}
                      value={gridThickness}
                      onChange={(e) => s.setSettings({ gridThickness: Number(e.target.value) })}
                      className="w-28 accent-coral"
                    />
                    <span className="tnum w-10 text-right font-mono text-[11px] text-muted">{gridThickness.toFixed(2)}pt</span>
                  </div>
                </Row>
              )}

              <Row title="World origin marker" desc="Show the subtle (0, 0) anchor dot on the canvas.">
                <Toggle
                  on={settings.showOrigin !== false}
                  onChange={(v) => s.setSettings({ showOrigin: v })}
                  label="World origin marker"
                />
              </Row>
            </>
          )}

          {tab === 'Layout' && (
            <>
              <Row title="Layout mode" desc="Free lets you place anywhere; Assisted tracks edits; Auto Grid always packs into a grid.">
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'free', label: 'Free' },
                      { id: 'semi', label: 'Assisted' },
                      { id: 'auto', label: 'Auto Grid' },
                    ] as Array<{ id: LayoutMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => s.setSettings({ layoutMode: m.id })}
                      className={cn(
                        'h-7 rounded-[4px] border px-2.5 text-[11px] transition-colors',
                        layoutMode === m.id ? 'border-coral/60 bg-coral-soft text-fg' : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </Row>

              <Row title="Show “Fix layout” button" desc="Display a bottom-left Fix layout pill after editing in Assisted mode.">
                <Toggle
                  on={!!settings.showFixLayout}
                  onChange={(v) => s.setSettings({ showFixLayout: v })}
                  label="Show Fix layout button"
                />
              </Row>

              <Row title="Align widgets now" desc="Pack all widgets on this workspace into a clean 24px grid.">
                <button
                  onClick={() => s.fixLayout()}
                  className="h-7 rounded-[4px] border border-line-strong px-3 text-[11.5px] text-fg-2 hover:text-fg"
                >
                  Fix layout
                </button>
              </Row>

              <Row title="Snap to grid" desc="Align positions and sizes to the grid. Hold Alt to bypass.">
                <Toggle on={settings.snap} onChange={(v) => s.setSettings({ snap: v })} label="Snap to grid" />
              </Row>

              <Row title="Grid size" desc="Snapping increment in canvas pixels.">
                <div className="flex gap-1">
                  {[4, 8, 16, 24].map((g) => (
                    <button
                      key={g}
                      onClick={() => s.setSettings({ grid: g })}
                      className={cn(
                        'h-7 w-9 rounded-[4px] border font-mono text-[11px]',
                        settings.grid === g ? 'border-coral/60 text-fg' : 'border-line text-muted hover:text-fg',
                      )}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </Row>

              <Row title="Alignment guides" desc="Show guides when edges or centres line up.">
                <Toggle on={settings.guides} onChange={(v) => s.setSettings({ guides: v })} label="Alignment guides" />
              </Row>
            </>
          )}

          {tab === 'Data' && (
            <>
              <Row title="Updates" desc="Firefox auto-updates via GitHub; check for new releases here.">
                <div className="flex items-center gap-2">
                  {updateResult && updateResult !== 'error' && (
                    updateResult.hasUpdate ? (
                      <a
                        href={updateResult.releaseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[11px] text-coral underline underline-offset-2"
                      >
                        v{updateResult.latestVersion} available
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] text-ok">Up to date</span>
                    )
                  )}
                  {updateResult === 'error' && <span className="font-mono text-[11px] text-muted">No release yet</span>}
                  <button
                    disabled={checkingUpdate}
                    onClick={async () => {
                      setCheckingUpdate(true)
                      try {
                        setUpdateResult(await checkForUpdates())
                      } catch {
                        setUpdateResult('error')
                      } finally {
                        setCheckingUpdate(false)
                      }
                    }}
                    className="h-7 rounded-[4px] border border-line-strong px-2.5 text-[11.5px] text-fg-2 hover:text-fg disabled:opacity-50"
                  >
                    {checkingUpdate ? 'Checking…' : 'Check'}
                  </button>
                </div>
              </Row>
              <Row title="Storage" desc="Layouts, widget settings and notes are stored locally in IndexedDB.">
                <span className="font-mono text-[11px] text-ok">local</span>
              </Row>
              <Row title="Welcome tour" desc="Replay the introductory walkthrough.">
                <button
                  onClick={() => s.setModal('tour')}
                  className="h-7 rounded-[4px] border border-line-strong px-2.5 text-[11.5px] text-fg-2 hover:text-fg"
                >
                  Show tour
                </button>
              </Row>
              <Row title="Export layout" desc="Download all workspaces as JSON.">
                <button onClick={exportJson} className="h-7 rounded-[4px] border border-line-strong px-2.5 text-[11.5px] text-fg-2 hover:text-fg">
                  Export
                </button>
              </Row>
              <Row title={`Reset “${wsName}”`} desc="Restore the default layout for this workspace. Undoable.">
                <button
                  onClick={() => {
                    s.resetWorkspace()
                    close()
                  }}
                  className="h-7 rounded-[4px] border border-line-strong px-2.5 text-[11.5px] text-fg-2 hover:text-fg"
                >
                  Reset
                </button>
              </Row>
              <Row title="Clear all data" desc="Remove every workspace and start fresh.">
                <button
                  onClick={() => (confirm ? clearAll() : setConfirm(true))}
                  className="h-7 rounded-[4px] border border-bad/40 px-2.5 text-[11.5px] text-bad hover:bg-bad/10"
                >
                  {confirm ? 'Confirm' : 'Clear'}
                </button>
              </Row>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
