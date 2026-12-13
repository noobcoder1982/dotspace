import { useEffect } from 'react'
import { useStore } from './store'
import { hydrate } from './lib/persist'
import { checkForUpdates } from './lib/updates'
import { useShortcuts } from './lib/shortcuts'
import Dock from './components/Dock'
import Canvas from './components/Canvas'
import TopBar from './components/TopBar'
import Toolbar from './components/Toolbar'
import ContextMenu from './components/ContextMenu'
import DynamicIsland from './components/DynamicIsland'
import FixLayoutButton from './components/FixLayoutButton'
import Library from './components/Library'
import SearchModal from './components/SearchModal'
import SettingsModal from './components/SettingsModal'
import ProfileModal from './components/ProfileModal'
import WelcomeTour from './components/WelcomeTour'
import { Logo } from './components/ui'

export default function App() {
  const hydrated = useStore((s) => s.hydrated)
  const modal = useStore((s) => s.modal)
  const font = useStore((s) => s.settings.font ?? 'windows')
  const theme = useStore((s) => s.settings.theme ?? 'dark')
  const accent = useStore((s) => s.settings.accent ?? '#dc7a63')
  useEffect(() => {
    hydrate().then(() => {
      try {
        if (localStorage.getItem('dotspace_tour_seen') !== '1') {
          useStore.getState().setModal('tour')
        }
      } catch {}
      checkForUpdates()
        .then((res) => {
          if (res.hasUpdate) {
            useStore.getState().setUpdateNotice({ version: res.latestVersion, url: res.xpiUrl || res.releaseUrl })
          }
        })
        .catch(() => {})
    })
    document.title = 'DOTSPACE'
  }, [])
  useEffect(() => {
    if (theme === 'light') document.documentElement.setAttribute('data-theme', 'light')
    else document.documentElement.removeAttribute('data-theme')
  }, [theme])
  useEffect(() => {
    document.documentElement.style.setProperty('--color-coral', accent)
    document.documentElement.style.setProperty('--color-coral-soft', `${accent}22`)
  }, [accent])
  useEffect(() => {
    const sansMap = {
      windows: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif",
      geist: "'Geist', ui-sans-serif, system-ui, sans-serif",
      inter: "'Inter', ui-sans-serif, system-ui, sans-serif",
      mono: "'Geist Mono', 'Cascadia Code', 'Consolas', ui-monospace, monospace",
    }
    const monoMap = {
      windows: "'Cascadia Mono', 'Cascadia Code', 'Consolas', ui-monospace, monospace",
      geist: "'Geist Mono', ui-monospace, monospace",
      inter: "'Inter', ui-sans-serif, system-ui, sans-serif",
      mono: "'Geist Mono', 'Cascadia Code', 'Consolas', ui-monospace, monospace",
    }
    document.documentElement.style.setProperty('--font-sans', sansMap[font] ?? sansMap.windows)
    document.documentElement.style.setProperty('--font-mono', monoMap[font] ?? monoMap.windows)
  }, [font])
  useShortcuts()

  if (!hydrated)
    return (
      <div className="grid h-full place-items-center bg-bg">
        <div className="animate-pulse">
          <Logo size={28} />
        </div>
      </div>
    )

  return (
    <div className="flex h-full w-full select-none bg-bg text-fg">
      <Dock />
      <main className="relative min-w-0 flex-1 overflow-hidden">
        <Canvas />
        <TopBar />
        <Toolbar />
      </main>
      <ContextMenu />
      <DynamicIsland />
      <FixLayoutButton />
      {modal === 'library' && <Library />}
      {modal === 'search' && <SearchModal />}
      {modal === 'settings' && <SettingsModal />}
      {modal === 'profile' && <ProfileModal />}
      {modal === 'tour' && <WelcomeTour />}
    </div>
  )
}
