import { useMemo, useState } from 'react'
import { Check, Cpu, Globe, HardDrive, Layers, Maximize2, Monitor, Pencil, X } from 'lucide-react'
import { useStore, active } from '../store'
import { Modal } from './ui'

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function detectGpu(): string {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!gl) return 'Hardware accelerated'
    const ext = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info')
    if (!ext) return 'WebGL GPU'
    const raw = String((gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
    const angle = raw.match(/ANGLE\s*\([^,]+,\s*([^,()]+(?:\([^)]*\))?)/i)
    if (angle?.[1]) return angle[1].trim()
    return raw.replace(/Direct3D.*$/i, '').trim() || 'WebGL GPU'
  } catch {
    return 'Hardware accelerated'
  }
}

function detectBrowser(): string {
  const ua = navigator.userAgent
  const ff = ua.match(/Firefox\/([\d.]+)/)
  if (ff) return `Firefox ${ff[1]}`
  const edg = ua.match(/Edg\/([\d.]+)/)
  if (edg) return `Microsoft Edge ${edg[1]}`
  const chr = ua.match(/Chrome\/([\d.]+)/)
  if (chr) return `Chrome ${chr[1]}`
  return 'Browser'
}

function detectOS(): string {
  const ua = navigator.userAgent
  if (/Windows NT 10\.0/.test(ua)) return 'Windows 10 / 11'
  if (/Windows/.test(ua)) return 'Windows'
  if (/Mac OS X/.test(ua)) return 'macOS'
  if (/Linux/.test(ua)) return 'Linux'
  return navigator.platform || 'Desktop'
}

export default function ProfileModal() {
  const profileName = useStore((s) => s.settings.profileName ?? 'Ava Chen')
  const wsCount = useStore((s) => s.order.length)
  const widgetCount = useStore((s) => active(s).widgets.length)
  const [draft, setDraft] = useState(profileName)
  const [saved, setSaved] = useState(false)

  const close = () => useStore.getState().setModal(null)

  const saveName = (e?: React.FormEvent) => {
    e?.preventDefault()
    const clean = draft.trim() || 'Ava Chen'
    setDraft(clean)
    useStore.getState().setSettings({ profileName: clean })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1400)
  }

  const specs = useMemo(() => {
    const cores = navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical cores` : 'Unavailable'
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    const ram = mem ? `${mem} GB+ (browser-reported)` : 'Protected by browser'
    const screenRes = `${window.screen.width} × ${window.screen.height} @ ${window.devicePixelRatio || 1}x`
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    return [
      { icon: Monitor, label: 'Operating System', value: detectOS() },
      { icon: Globe, label: 'Browser', value: detectBrowser() },
      { icon: Cpu, label: 'Processor', value: cores },
      { icon: HardDrive, label: 'Memory', value: ram },
      { icon: Layers, label: 'Graphics (GPU)', value: detectGpu() },
      { icon: Maximize2, label: 'Display', value: `${screenRes} · ${tz}` },
    ]
  }, [])

  return (
    <Modal onClose={close} label="Profile" className="w-[min(540px,94vw)] overflow-hidden p-0">
      <div className="relative flex items-center gap-4 border-b border-line bg-canvas/70 px-6 py-5">
        <div className="grid size-14 shrink-0 place-items-center rounded-full border border-coral/40 bg-coral-soft font-mono text-[18px] font-semibold text-coral">
          {initialsOf(draft || profileName)}
        </div>
        <div className="min-w-0 flex-1">
          <form onSubmit={saveName} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => saveName()}
              maxLength={32}
              aria-label="Display name"
              className="h-8 min-w-0 flex-1 rounded-[5px] border border-line bg-surface px-2.5 text-[14px] font-medium text-fg outline-none focus:border-coral/60"
            />
            <button
              type="submit"
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-[5px] border border-line-strong bg-raised px-2.5 text-[11.5px] font-medium text-fg-2 transition-colors hover:text-fg"
            >
              {saved ? (
                <>
                  <Check size={13} className="text-ok" /> Saved
                </>
              ) : (
                <>
                  <Pencil size={12} /> Save
                </>
              )}
            </button>
          </form>
          <div className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-muted">
            <span>Local profile</span>
            <span className="text-faint">·</span>
            <span>{wsCount} workspaces</span>
            <span className="text-faint">·</span>
            <span>{widgetCount} widgets active</span>
          </div>
        </div>
        <button
          aria-label="Close"
          onClick={close}
          className="grid size-8 shrink-0 place-items-center self-start rounded text-muted hover:bg-hover hover:text-fg"
        >
          <X size={15} />
        </button>
      </div>

      <div className="px-6 py-5">
        <div className="label mb-3">About this PC</div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {specs.map((sp) => {
            const Icon = sp.icon
            return (
              <div key={sp.label} className="flex items-start gap-3 rounded-[7px] border border-line bg-canvas/60 p-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-[5px] border border-line bg-surface text-coral">
                  <Icon size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[9.5px] uppercase tracking-wider text-muted">{sp.label}</div>
                  <div className="mt-0.5 truncate text-[12px] font-medium text-fg" title={sp.value}>
                    {sp.value}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
