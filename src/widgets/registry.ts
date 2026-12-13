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
  text: TextEl,
  shape: ShapeEl,
  image: ImageEl,
}
