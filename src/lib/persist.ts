import { useStore, type State } from '../store'
import { idbGet, idbSet } from './idb'
import { META } from '../widgets/meta'
import type { Settings, Workspace } from '../types'

const KEY = 'state-v1'

interface Saved {
  workspaces: Record<string, Workspace>
  order: string[]
  activeId: string
  settings: Settings
}

const pick = (s: State): Saved => ({
  workspaces: s.workspaces,
  order: s.order,
  activeId: s.activeId,
  settings: s.settings,
})

let started = false

export async function hydrate() {
  try {
    const saved = await idbGet<Saved>(KEY)
    if (saved?.order?.length && saved.workspaces) {
      // Drop any widget types that no longer exist.
      for (const w of Object.values(saved.workspaces)) w.widgets = w.widgets.filter((x) => META[x.type])
      const order = saved.order.filter((id) => saved.workspaces[id])
      useStore.setState({
        workspaces: saved.workspaces,
        order,
        activeId: saved.workspaces[saved.activeId] ? saved.activeId : order[0],
        settings: { ...useStore.getState().settings, ...saved.settings },
        lastSaved: Date.now(),
      })
    }
  } finally {
    useStore.setState({ hydrated: true })
    startAutosave()
  }
}

function startAutosave() {
  if (started) return
  started = true
  let timer: ReturnType<typeof setTimeout> | undefined
  useStore.subscribe((s, prev) => {
    if (
      s.workspaces === prev.workspaces &&
      s.order === prev.order &&
      s.activeId === prev.activeId &&
      s.settings === prev.settings
    )
      return
    if (s.saveStatus !== 'saving') useStore.setState({ saveStatus: 'saving' })
    clearTimeout(timer)
    timer = setTimeout(async () => {
      await idbSet(KEY, pick(useStore.getState()))
      useStore.setState({ saveStatus: 'saved', lastSaved: Date.now() })
    }, 500)
  })
}

export async function clearAll() {
  await idbSet(KEY, null)
  location.reload()
}
