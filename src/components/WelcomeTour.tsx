import { useState } from 'react'
import { LayoutGrid, Music2, Sparkles, Tv } from 'lucide-react'
import { useStore } from '../store'
import { Logo, Modal } from './ui'

const TOUR_KEY = 'dotspace_tour_seen'

const STEPS = [
  {
    title: 'Welcome to DOTSPACE 1.0.19',
    body: 'A spatial new-tab canvas with live widgets, smooth Ctrl+scroll zoom, and Figma-style grid snapping.',
    badge: '1.0.19',
    icon: null,
  },
  {
    title: 'Live Music & Lyrics',
    body: 'Syncs automatically with YouTube Music and BitChord — featuring adaptive album-cover colors, soft cover glow, and word-by-word lyrics.',
    badge: 'MEDIA',
    icon: Music2,
  },
  {
    title: 'New: YouTube Video & Themes',
    body: 'Drop a YouTube Video widget from the library (glowing NEW), or customize light/dark mode, accents, fonts, wallpapers, and gridlines in Settings.',
    badge: 'NEW',
    icon: Tv,
  },
]

export default function WelcomeTour() {
  const [step, setStep] = useState(0)
  const close = () => {
    try {
      localStorage.setItem(TOUR_KEY, '1')
    } catch {}
    useStore.getState().setModal(null)
  }

  const current = STEPS[step]
  const StepIcon = current.icon
  const isLast = step === STEPS.length - 1

  return (
    <Modal onClose={close} label="Welcome to DOTSPACE" className="w-[min(460px,92vw)] overflow-hidden !rounded-[12px] !border-line-strong !bg-[#141416] !p-3">
      <div
        className="relative flex h-[210px] flex-col items-center justify-center overflow-hidden rounded-[8px] border border-white/10"
        style={{
          background:
            'radial-gradient(ellipse 80% 70% at 50% 20%, rgba(255,255,255,0.09), rgba(18,18,20,0.96) 72%), linear-gradient(180deg, #1b1b1e 0%, #101012 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div className="relative z-10 flex flex-col items-center gap-3">
          {StepIcon ? (
            <div className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/5 text-fg shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
              <StepIcon size={26} className="text-coral" />
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Logo size={34} />
              <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text font-mono text-[24px] font-bold tracking-[0.12em] text-transparent">
                DOTSPACE
              </span>
            </div>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10.5px] tracking-widest text-white/65">
            {step === 2 && <Sparkles size={10} className="text-coral" />}
            {current.badge}
          </span>
        </div>
      </div>

      <div className="px-2 pb-1.5 pt-4">
        <div className="text-[16px] font-semibold tracking-tight text-white">{current.title}</div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">{current.body}</p>

        <div className="mt-6 flex items-center justify-between">
          <span className="tnum font-mono text-[11.5px] text-white/45">
            {step + 1} / {STEPS.length}
          </span>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="h-9 rounded-[7px] border border-white/10 px-3.5 text-[12.5px] font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? close() : setStep((s) => s + 1))}
              className="flex h-9 items-center gap-1.5 rounded-[7px] bg-white px-4 text-[12.5px] font-semibold text-[#111113] transition-opacity hover:opacity-90"
            >
              {isLast ? (
                <>
                  <LayoutGrid size={13} /> Get started
                </>
              ) : (
                'Next'
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
