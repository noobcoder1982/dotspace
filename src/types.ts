export type WidgetType =
  | 'clock'
  | 'calendar'
  | 'music'
  | 'youtube'
  | 'github'
  | 'uptime'
  | 'tasks'
  | 'notes'
  | 'system'
  | 'weather'
  | 'pomodoro'
  | 'worldclock'
  | 'calculator'
  | 'countdown'
  | 'habits'
  | 'bookmarks'
  | 'imageframe'
  | 'text'
  | 'shape'
  | 'image'

export interface Widget {
  id: string
  type: WidgetType
  name: string
  x: number
  y: number
  w: number
  h: number
  z: number
  locked?: boolean
  collapsed?: boolean
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>
}

export interface Viewport {
  x: number
  y: number
  zoom: number
}

export type WorkspaceIcon = 'code' | 'user' | 'briefcase' | 'study' | 'folder'

export interface Workspace {
  id: string
  name: string
  icon: WorkspaceIcon
  widgets: Widget[]
  viewport: Viewport | null
}

export type Tool = 'select' | 'hand' | 'shape' | 'text' | 'image'

export interface Guide {
  axis: 'x' | 'y'
  pos: number
  from: number
  to: number
}

export type FontPreset = 'windows' | 'geist' | 'inter' | 'mono'
export type ThemeMode = 'dark' | 'light'
export type GridPattern = 'dots' | 'grid' | 'none'
export type MusicStyle = 'classic' | 'vinyl' | 'minimal' | 'poster'
export type LayoutMode = 'free' | 'semi' | 'auto'
export type DockStyle = 'pill' | 'sidebar'

export interface Settings {
  snap: boolean
  grid: number
  guides: boolean
  font?: FontPreset
  theme?: ThemeMode
  accent?: string
  bgImage?: string
  bgBlur?: number
  bgPattern?: GridPattern
  dotSize?: number
  gridThickness?: number
  showOrigin?: boolean
  musicStyle?: MusicStyle
  musicBlur?: boolean
  coverGlow?: boolean
  lyricsTranslit?: boolean
  layoutMode?: LayoutMode
  showFixLayout?: boolean
  dockStyle?: DockStyle
  profileName?: string
}

export type Modal = null | 'library' | 'search' | 'settings' | 'tour' | 'profile'
