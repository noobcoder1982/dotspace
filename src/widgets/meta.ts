import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  Bookmark,
  Calculator,
  CalendarDays,
  Clock3,
  CloudSun,
  Cpu,
  Flame,
  Frame,
  Globe,
  Hourglass,
  Image as ImageIcon,
  ListChecks,
  Music2,
  Square,
  StickyNote,
  Timer,
  Type,
  GitBranch,
  Tv,
} from 'lucide-react'
import type { WidgetType } from '../types'
import { daysFromNow, uid } from '../lib/util'

export type Category = 'Productivity' | 'Developer' | 'Media' | 'Monitoring' | 'Information'

export interface SettingDef {
  key: string
  label: string
  type: 'toggle' | 'select'
  options?: { value: string; label: string }[]
}

export interface WidgetMeta {
  type: WidgetType
  name: string
  description: string
  category: Category | null
  icon: LucideIcon
  chrome: boolean
  isNew?: boolean
  sizes: { compact: { w: number; h: number }; expanded: { w: number; h: number } }
  min: { w: number; h: number }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  defaultData: () => Record<string, any>
  settings?: SettingDef[]
}

export const sampleEvents = () => [
  { id: uid(), title: 'Team standup', date: daysFromNow(0), time: '09:30', tone: 'muted', place: 'Zoom' },
  { id: uid(), title: 'Project Review', date: daysFromNow(2), time: '14:00', tone: 'coral', place: 'Room 4B' },
  { id: uid(), title: 'CNS Examination', date: daysFromNow(5), time: '09:00', tone: 'violet', place: 'Hall C' },
  { id: uid(), title: 'Business Meeting', date: daysFromNow(9), time: '11:30', tone: 'coral', place: 'HQ · 12th floor' },
  { id: uid(), title: 'Design critique', date: daysFromNow(12), time: '16:00', tone: 'muted', place: 'Studio' },
  { id: uid(), title: 'Quarterly planning', date: daysFromNow(18), time: '10:00', tone: 'violet', place: 'Boardroom' },
]

export const META: Record<WidgetType, WidgetMeta> = {
  clock: {
    type: 'clock',
    name: 'Clock',
    description: 'Local time and date in large, quiet type.',
    category: 'Information',
    icon: Clock3,
    chrome: true,
    sizes: { compact: { w: 232, h: 152 }, expanded: { w: 296, h: 184 } },
    min: { w: 200, h: 136 },
    defaultData: () => ({ h24: false, seconds: true }),
    settings: [
      { key: 'h24', label: '24-hour format', type: 'toggle' },
      { key: 'seconds', label: 'Show seconds', type: 'toggle' },
    ],
  },
  calendar: {
    type: 'calendar',
    name: 'Calendar',
    description: 'Month view with upcoming events beside it.',
    category: 'Productivity',
    icon: CalendarDays,
    chrome: true,
    sizes: { compact: { w: 296, h: 336 }, expanded: { w: 576, h: 336 } },
    min: { w: 264, h: 296 },
    defaultData: () => ({ offset: 0, mondayStart: true, events: sampleEvents() }),
    settings: [{ key: 'mondayStart', label: 'Week starts Monday', type: 'toggle' }],
  },
  music: {
    type: 'music',
    name: 'Now Playing',
    description: 'Compact player with artwork, queue and controls.',
    category: 'Media',
    icon: Music2,
    chrome: true,
    sizes: { compact: { w: 296, h: 176 }, expanded: { w: 296, h: 336 } },
    min: { w: 248, h: 168 },
    defaultData: () => ({ track: 0, shuffle: false, repeat: 'off', lyricsSize: 'auto', coverGlow: true }),
    settings: [
      { key: 'coverGlow', label: 'Album cover glow', type: 'toggle' },
      {
        key: 'lyricsSize',
        label: 'Lyrics size',
        type: 'select',
        options: [
          { value: 'auto', label: 'Auto' },
          { value: 'sm', label: 'Small' },
          { value: 'md', label: 'Medium' },
          { value: 'lg', label: 'Large' },
          { value: 'xl', label: 'XL' },
        ],
      },
    ],
  },
  youtube: {
    type: 'youtube',
    name: 'YouTube Video',
    description: 'Embed a YouTube URL or carry over playback from a background tab.',
    category: 'Media',
    icon: Tv,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 320, h: 240 }, expanded: { w: 420, h: 312 } },
    min: { w: 264, h: 200 },
    defaultData: () => ({ videoId: '', queue: [] }),
  },
  github: {
    type: 'github',
    name: 'Repository',
    description: 'Commits, pull requests and activity for a repo.',
    category: 'Developer',
    icon: GitBranch,
    chrome: true,
    sizes: { compact: { w: 296, h: 248 }, expanded: { w: 296, h: 448 } },
    min: { w: 264, h: 208 },
    defaultData: () => ({ repo: 'dotspace-labs/dotspace' }),
    settings: [
      {
        key: 'repo',
        label: 'Repository',
        type: 'select',
        options: [
          { value: 'dotspace-labs/dotspace', label: 'dotspace-labs/dotspace' },
          { value: 'dotspace-labs/canvas-kit', label: 'dotspace-labs/canvas-kit' },
          { value: 'avachen/thesis-notes', label: 'avachen/thesis-notes' },
        ],
      },
    ],
  },
  uptime: {
    type: 'uptime',
    name: 'Uptime',
    description: 'Availability, status codes and response times.',
    category: 'Monitoring',
    icon: Activity,
    chrome: true,
    sizes: { compact: { w: 336, h: 256 }, expanded: { w: 576, h: 296 } },
    min: { w: 296, h: 200 },
    defaultData: () => ({ graph: true }),
    settings: [{ key: 'graph', label: 'Response-time graph', type: 'toggle' }],
  },
  tasks: {
    type: 'tasks',
    name: 'Tasks',
    description: 'A checklist with progress for one task group.',
    category: 'Productivity',
    icon: ListChecks,
    chrome: true,
    sizes: { compact: { w: 272, h: 256 }, expanded: { w: 296, h: 336 } },
    min: { w: 232, h: 200 },
    defaultData: () => ({
      group: 'Today',
      tasks: [
        { id: uid(), text: 'Review open pull requests', done: false },
        { id: uid(), text: 'Write weekly update', done: false },
      ],
    }),
    settings: [{ key: 'hideDone', label: 'Hide completed', type: 'toggle' }],
  },
  notes: {
    type: 'notes',
    name: 'Notes',
    description: 'Plain monospace notes that save as you type.',
    category: 'Productivity',
    icon: StickyNote,
    chrome: true,
    sizes: { compact: { w: 272, h: 224 }, expanded: { w: 296, h: 416 } },
    min: { w: 200, h: 160 },
    defaultData: () => ({ text: '', updatedAt: Date.now() }),
  },
  system: {
    type: 'system',
    name: 'System',
    description: 'CPU, memory and GPU load.',
    category: 'Monitoring',
    icon: Cpu,
    chrome: true,
    sizes: { compact: { w: 248, h: 176 }, expanded: { w: 272, h: 216 } },
    min: { w: 224, h: 168 },
    defaultData: () => ({ rate: '1500' }),
    settings: [
      {
        key: 'rate',
        label: 'Refresh',
        type: 'select',
        options: [
          { value: '800', label: 'Fast' },
          { value: '1500', label: 'Normal' },
          { value: '4000', label: 'Slow' },
        ],
      },
    ],
  },
  weather: {
    type: 'weather',
    name: 'Weather',
    description: 'Live local forecast and 5-day outlook via Open-Meteo.',
    category: 'Information',
    icon: CloudSun,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 248, h: 184 }, expanded: { w: 344, h: 280 } },
    min: { w: 216, h: 168 },
    defaultData: () => ({ unit: 'C', city: '' }),
    settings: [
      {
        key: 'unit',
        label: 'Temperature unit',
        type: 'select',
        options: [
          { value: 'C', label: 'Celsius (°C)' },
          { value: 'F', label: 'Fahrenheit (°F)' },
        ],
      },
    ],
  },
  pomodoro: {
    type: 'pomodoro',
    name: 'Pomodoro',
    description: 'Focus and break timer with chime alerts and session count.',
    category: 'Productivity',
    icon: Timer,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 248, h: 184 }, expanded: { w: 304, h: 248 } },
    min: { w: 224, h: 176 },
    defaultData: () => ({ mode: 'focus', running: false, remainingMs: 25 * 60 * 1000, sessions: 0, sound: true }),
    settings: [{ key: 'sound', label: 'Completion chime', type: 'toggle' }],
  },
  worldclock: {
    type: 'worldclock',
    name: 'World Clock',
    description: 'Multiple timezones side-by-side with day/night indicators.',
    category: 'Information',
    icon: Globe,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 264, h: 232 }, expanded: { w: 400, h: 248 } },
    min: { w: 224, h: 184 },
    defaultData: () => ({
      h24: false,
      zones: [
        { id: '1', city: 'New York', tz: 'America/New_York' },
        { id: '2', city: 'London', tz: 'Europe/London' },
        { id: '3', city: 'Tokyo', tz: 'Asia/Tokyo' },
      ],
    }),
    settings: [{ key: 'h24', label: '24-hour format', type: 'toggle' }],
  },
  calculator: {
    type: 'calculator',
    name: 'Calculator',
    description: 'Quick math evaluator and unit converter.',
    category: 'Productivity',
    icon: Calculator,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 248, h: 288 }, expanded: { w: 304, h: 336 } },
    min: { w: 224, h: 256 },
    defaultData: () => ({ tab: 'calc' }),
  },
  countdown: {
    type: 'countdown',
    name: 'Countdown',
    description: 'Track days and hours remaining to target events.',
    category: 'Productivity',
    icon: Hourglass,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 248, h: 176 }, expanded: { w: 304, h: 288 } },
    min: { w: 216, h: 160 },
    defaultData: () => ({
      activeId: '1',
      events: [
        { id: '1', title: 'Launch Day', date: daysFromNow(14) },
        { id: '2', title: 'New Year', date: `${new Date().getFullYear() + 1}-01-01` },
      ],
    }),
  },
  habits: {
    type: 'habits',
    name: 'Habit Tracker',
    description: 'Daily check-ins with streaks and mini activity heatmap.',
    category: 'Productivity',
    icon: Flame,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 272, h: 264 }, expanded: { w: 368, h: 312 } },
    min: { w: 232, h: 216 },
    defaultData: () => ({
      habits: [
        { id: '1', name: 'Read 20 pages', dates: [daysFromNow(-2), daysFromNow(-1), daysFromNow(0)] },
        { id: '2', name: 'Workout', dates: [daysFromNow(-3), daysFromNow(-1)] },
        { id: '3', name: 'Deep work', dates: [daysFromNow(-1), daysFromNow(0)] },
      ],
    }),
  },
  bookmarks: {
    type: 'bookmarks',
    name: 'Bookmarks',
    description: 'Custom quick-link grid with auto-fetched site favicons.',
    category: 'Productivity',
    icon: Bookmark,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 272, h: 216 }, expanded: { w: 384, h: 248 } },
    min: { w: 224, h: 184 },
    defaultData: () => ({
      links: [
        { id: '1', title: 'GitHub', url: 'https://github.com' },
        { id: '2', title: 'YouTube', url: 'https://youtube.com' },
        { id: '3', title: 'Gmail', url: 'https://mail.google.com' },
        { id: '4', title: 'ChatGPT', url: 'https://chatgpt.com' },
      ],
    }),
  },
  imageframe: {
    type: 'imageframe',
    name: 'Image Frame',
    description: 'Pin a custom photo, GIF, or aesthetic frame with caption.',
    category: 'Media',
    icon: Frame,
    chrome: true,
    isNew: true,
    sizes: { compact: { w: 248, h: 216 }, expanded: { w: 344, h: 280 } },
    min: { w: 184, h: 168 },
    defaultData: () => ({ src: '', caption: '', fit: 'cover' }),
    settings: [
      {
        key: 'fit',
        label: 'Image fit',
        type: 'select',
        options: [
          { value: 'cover', label: 'Fill' },
          { value: 'contain', label: 'Fit' },
        ],
      },
    ],
  },
  text: {
    type: 'text',
    name: 'Text',
    description: 'Free text on the canvas.',
    category: null,
    icon: Type,
    chrome: false,
    sizes: { compact: { w: 200, h: 40 }, expanded: { w: 320, h: 56 } },
    min: { w: 48, h: 24 },
    defaultData: () => ({ text: 'Text', size: 'md' }),
    settings: [
      {
        key: 'size',
        label: 'Size',
        type: 'select',
        options: [
          { value: 'sm', label: 'Label' },
          { value: 'md', label: 'Body' },
          { value: 'lg', label: 'Heading' },
          { value: 'xl', label: 'Display' },
        ],
      },
    ],
  },
  shape: {
    type: 'shape',
    name: 'Rectangle',
    description: 'A plain shape for grouping or annotation.',
    category: null,
    icon: Square,
    chrome: false,
    sizes: { compact: { w: 120, h: 120 }, expanded: { w: 240, h: 160 } },
    min: { w: 16, h: 16 },
    defaultData: () => ({ fill: 'outline', kind: 'rect' }),
    settings: [
      {
        key: 'kind',
        label: 'Shape',
        type: 'select',
        options: [
          { value: 'rect', label: 'Rectangle' },
          { value: 'ellipse', label: 'Ellipse' },
        ],
      },
      {
        key: 'fill',
        label: 'Fill',
        type: 'select',
        options: [
          { value: 'outline', label: 'Outline' },
          { value: 'surface', label: 'Surface' },
          { value: 'coral', label: 'Coral' },
          { value: 'violet', label: 'Violet' },
        ],
      },
    ],
  },
  image: {
    type: 'image',
    name: 'Image',
    description: 'A local image placed on the canvas.',
    category: null,
    icon: ImageIcon,
    chrome: false,
    sizes: { compact: { w: 200, h: 140 }, expanded: { w: 360, h: 240 } },
    min: { w: 32, h: 32 },
    defaultData: () => ({ src: '' }),
    settings: [
      {
        key: 'fit',
        label: 'Fit',
        type: 'select',
        options: [
          { value: 'cover', label: 'Fill' },
          { value: 'contain', label: 'Fit' },
        ],
      },
    ],
  },
}

export const LIBRARY_TYPES: WidgetType[] = [
  'clock',
  'weather',
  'worldclock',
  'calendar',
  'tasks',
  'pomodoro',
  'habits',
  'countdown',
  'notes',
  'bookmarks',
  'calculator',
  'github',
  'music',
  'youtube',
  'imageframe',
  'uptime',
  'system',
]
export const CATEGORIES: Category[] = ['Productivity', 'Developer', 'Media', 'Monitoring', 'Information']
