import type { ComponentType } from 'react'
import type { WidgetType } from '../types'
import type { WidgetProps } from './types'
import Clock from './Clock'
import Calendar from './Calendar'
import Music from './Music'
import YouTube from './YouTube'
import GitHub from './GitHub'
import Uptime from './Uptime'
import Tasks from './Tasks'
import Notes from './Notes'
import System from './System'
import Weather from './Weather'
import Pomodoro from './Pomodoro'
import WorldClock from './WorldClock'
import Calculator from './Calculator'
import Countdown from './Countdown'
import HabitTracker from './HabitTracker'
import Bookmarks from './Bookmarks'
import ImageFrame from './ImageFrame'
import { ImageEl, ShapeEl, TextEl } from './Elements'

export const COMPONENTS: Record<WidgetType, ComponentType<WidgetProps>> = {
  clock: Clock,
  calendar: Calendar,
  music: Music,
  youtube: YouTube,
  github: GitHub,
  uptime: Uptime,
  tasks: Tasks,
  notes: Notes,
  system: System,
  weather: Weather,
  pomodoro: Pomodoro,
  worldclock: WorldClock,
  calculator: Calculator,
  countdown: Countdown,
  habits: HabitTracker,
  bookmarks: Bookmarks,
  imageframe: ImageFrame,
  text: TextEl,
  shape: ShapeEl,
  image: ImageEl,
}
