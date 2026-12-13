import type { Widget, WidgetType, Workspace, WorkspaceIcon } from '../types'
import { META } from '../widgets/meta'
import { uid } from '../lib/util'

type Spec = [WidgetType, number, number, number, number, Record<string, unknown>?]

function build(specs: Spec[]): Widget[] {
  return specs.map(([type, x, y, w, h, data], i) => ({
    id: uid(),
    type,
    name: META[type].name,
    x,
    y,
    w,
    h,
    z: i + 1,
    data: { ...META[type].defaultData(), ...(data ?? {}) },
  }))
}

const tasks = (items: [string, boolean][]) => items.map(([text, done]) => ({ id: uid(), text, done }))

function ws(name: string, icon: WorkspaceIcon, specs: Spec[]): Workspace {
  return { id: uid(), name, icon, widgets: build(specs), viewport: null }
}

export function createDefaultWorkspaces(): Workspace[] {
  return [
    ws('Home', 'user', [
      ['clock', 0, 0, 296, 184],
      ['music', 0, 208, 296, 336],
      ['calendar', 320, 0, 576, 544],
    ]),
    ws('Personal', 'user', [
      ['clock', 0, 0, 296, 184, { seconds: false }],
      ['music', 0, 208, 296, 336, { track: 2 }],
      ['calendar', 320, 0, 576, 336],
      [
        'notes',
        320,
        360,
        280,
        296,
        { text: 'groceries\n- oat milk\n- lemons\n- espresso beans\n\nweekend\n- call mum\n- return library books' },
      ],
      [
        'tasks',
        624,
        360,
        272,
        296,
        {
          group: 'Home',
          tasks: tasks([
            ['Book dentist appointment', false],
            ['Water the plants', true],
            ['Renew passport', false],
          ]),
        },
      ],
    ]),
    ws('Business', 'briefcase', [
      ['calendar', 0, 0, 576, 336],
      ['uptime', 0, 360, 576, 296],
      [
        'tasks',
        600,
        0,
        296,
        336,
        {
          group: 'Q3 Launch',
          tasks: tasks([
            ['Finalise pricing page', true],
            ['Partner deck v3', false],
            ['Legal review of ToS', false],
            ['Prepare Business Meeting agenda', false],
          ]),
        },
      ],
      [
        'notes',
        600,
        360,
        296,
        296,
        { text: 'meeting — acme corp\n\nattendees: J. Ortiz, L. Brandt\n\n- renewal at 12% uplift\n- wants SSO by Q4\n- follow up friday' },
      ],
      ['clock', 920, 0, 272, 184, { seconds: false }],
    ]),
    ws('Study', 'study', [
      ['clock', 0, 0, 296, 184],
      [
        'tasks',
        0,
        208,
        296,
        336,
        {
          group: 'CNS Examination',
          tasks: tasks([
            ['Cranial nerves flashcards', true],
            ['Spinal tracts summary', false],
            ['Past paper 2022', false],
            ['Neuro-anatomy atlas ch. 7', false],
          ]),
        },
      ],
      ['calendar', 320, 0, 576, 336],
      [
        'notes',
        320,
        360,
        576,
        296,
        {
          text: 'dorsal column–medial lemniscus\n  fine touch, vibration, proprioception\n  decussates in the medulla\n\nspinothalamic tract\n  pain + temperature\n  decussates at spinal level (1–2 segments)\n\ncorticospinal\n  85–90% cross at the pyramids',
        },
      ],
      ['music', 920, 0, 272, 336, { track: 3 }],
    ]),
  ]
}
