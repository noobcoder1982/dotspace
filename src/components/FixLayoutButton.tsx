import { LayoutGrid } from 'lucide-react'
import { useStore } from '../store'
import { cn } from '../lib/util'

export default function FixLayoutButton() {
  const mode = useStore((s) => s.settings.layoutMode ?? 'semi')
  const enabled = useStore((s) => !!s.settings.showFixLayout)
  const dockStyle = useStore((s) => s.settings.dockStyle ?? 'pill')
  const dirty = useStore((s) => s.layoutDirty)
  const visible = enabled && mode === 'semi' && dirty

  return (
    <div
      className={cn(
        'fixed bottom-5 z-40 transition-all duration-300 ease-[cubic-bezier(0.22,1.25,0.36,1)]',
        dockStyle === 'sidebar' ? 'left-[92px]' : 'left-[76px]',
        visible ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-5 opacity-0',
      )}
    >
      <button
        type="button"
        onClick={() => useStore.getState().fixLayout()}
        className="flex h-9 items-center gap-2 rounded-full border border-coral/50 bg-surface/95 px-3.5 text-[12px] font-medium text-fg shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-coral hover:bg-raised"
      >
        <LayoutGrid size={13} className="text-coral" />
        Fix layout
      </button>
    </div>
  )
}
