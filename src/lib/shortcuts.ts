import { useEffect } from 'react'
import { useStore } from '../store'
import { isTypingTarget } from './util'
import { placeImage } from '../components/Canvas'

export function useShortcuts() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = useStore.getState()
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()

      if (e.key === 'Escape') {
        if (s.modal) return s.setModal(null)
        if (s.contextMenu) return s.closeContextMenu()
        if (isTypingTarget(e.target)) return (e.target as HTMLElement).blur()
        if (s.tool !== 'select') return s.setTool('select')
        return s.select([])
      }
      if (mod && k === 'k') {
        e.preventDefault()
        return s.setModal(s.modal === 'search' ? null : 'search')
      }
      if (mod && e.key === ',') {
        e.preventDefault()
        return s.setModal('settings')
      }
      if (isTypingTarget(e.target) || s.modal) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) s.setSpace(true)
        return
      }
      if (e.altKey && /^Digit[1-9]$/.test(e.code)) {
        const id = s.order[Number(e.code.slice(5)) - 1]
        if (id) {
          e.preventDefault()
          s.switchWorkspace(id)
        }
        return
      }
      if (mod) {
        const handled = (() => {
          if (k === 'z') return e.shiftKey ? s.redo() : s.undo(), true
          if (k === 'y') return s.redo(), true
          if (k === 'd') return s.duplicate(), true
          if (k === 'a') return s.select(s.workspaces[s.activeId].widgets.map((w) => w.id)), true
          if (e.key === '=' || e.key === '+') return s.zoomBy(1.12), true
          if (e.key === '-' || e.key === '_') return s.zoomBy(1 / 1.12), true
          if (e.key === '0') return s.zoomTo(1), true
          return false
        })()
        if (handled) e.preventDefault()
        return
      }
      if (e.shiftKey && e.code === 'Digit1') return s.zoomToFit()
      if (e.shiftKey && e.code === 'Digit2') return s.selection.length && s.zoomToFit(s.selection)
      if (e.shiftKey && k === 'l') return s.selection.length && s.toggleLock()

      const step = (e.shiftKey ? 5 : 1) * s.settings.grid
      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          e.preventDefault()
          return s.remove()
        case 'ArrowLeft':
          e.preventDefault()
          return s.nudge(-step, 0)
        case 'ArrowRight':
          e.preventDefault()
          return s.nudge(step, 0)
        case 'ArrowUp':
          e.preventDefault()
          return s.nudge(0, -step)
        case 'ArrowDown':
          e.preventDefault()
          return s.nudge(0, step)
        case ']':
          return s.bringToFront()
        case '[':
          return s.sendToBack()
      }
      if (k === 'v') s.setTool('select')
      else if (k === 'h') s.setTool('hand')
      else if (k === 'r') s.setTool('shape')
      else if (k === 't') s.setTool('text')
      else if (k === 'i') placeImage()
      else if (k === 'w' || e.key === '+') s.setModal('library')
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') useStore.getState().setSpace(false)
    }
    const blur = () => useStore.getState().setSpace(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
}
