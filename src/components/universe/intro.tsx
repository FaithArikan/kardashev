import type { FC, ReactNode } from 'react'

import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '@/lib/universe/motion'
import { replayReveals } from '@/lib/universe/gravity'
import { beginIntro, endIntro } from '@/lib/universe/store'
import { getLiveKardashev } from '@/lib/kardashev'

const DURATION_MS = 1350

export const Intro: FC = (): ReactNode => {
  const [playing, setPlaying] = useState(true)
  const [progress, setProgress] = useState(0)
  const [fading, setFading] = useState(false)
  const doneRef = useRef(false)
  const finishRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    if (prefersReducedMotion()) {
      endIntro()
      window.dispatchEvent(new CustomEvent('kardashev:intro-done'))
      setPlaying(false)
      return
    }

    beginIntro({})
    const start = performance.now()
    let rafId = 0

    const finish = (): void => {
      if (doneRef.current) return
      doneRef.current = true
      window.cancelAnimationFrame(rafId)
      setProgress(1)
      setFading(true)
      endIntro()
      replayReveals()
      window.dispatchEvent(new CustomEvent('kardashev:intro-done'))

      window.setTimeout(() => {
        setPlaying(false)
      }, 650)
    }

    finishRef.current = finish

    const tick = (now: number): void => {
      if (doneRef.current) return
      const t = Math.min(1, (now - start) / DURATION_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      setProgress(eased)

      if (t >= 1) {
        finish()
      }
      else {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)

    const onSkip = (): void => finish()
    window.addEventListener('wheel', onSkip, { passive: true })
    window.addEventListener('keydown', onSkip)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('wheel', onSkip)
      window.removeEventListener('keydown', onSkip)
      if (!doneRef.current) {
        endIntro()
        window.dispatchEvent(new CustomEvent('kardashev:intro-done'))
      }
    }
  }, [])

  if (!playing) return null

  const liveK = getLiveKardashev(Date.now(), 0.022).k
  const currentK = (liveK * progress).toFixed(6)
  const pct = Math.round(progress * 100)

  return (
    <div
      id='umbra-intro'
      onClick={() => finishRef.current()}
      className={`fixed inset-0 z-[55] flex flex-col items-center justify-center bg-void px-6 transition-opacity duration-700 ease-out ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className='w-full max-w-sm space-y-5 text-center'>
        <p
          className={`label-caps text-muted-foreground transition-opacity duration-300 ${
            fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          Calibrating Kardashev Scale
        </p>

        <div
          className={`display-serif text-[clamp(3.2rem,9vw,5.5rem)] leading-none text-foreground tabular-nums transition-all duration-700 ease-out ${
            fading ? '-translate-y-[18vh] scale-125 opacity-0' : 'translate-y-0 scale-100 opacity-100'
          }`}
        >
          {currentK}
        </div>

        <div
          className={`relative h-px w-full overflow-hidden bg-border transition-opacity duration-300 ${
            fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className='h-full bg-flare transition-[width] duration-75'
            style={{ width: `${pct}%` }}
          />
        </div>

        <div
          className={`flex items-center justify-between font-mono text-[0.7rem] text-muted-foreground tabular-nums transition-opacity duration-300 ${
            fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span>Type 0 · Great Filter Threshold</span>
          <span className='text-flare'>{pct}%</span>
        </div>
      </div>

      <button
        type='button'
        onClick={event => {
          event.stopPropagation()
          finishRef.current()
        }}
        className={`label-caps link-line absolute bottom-6 right-6 text-muted-foreground/70 transition-colors duration-300 hover:text-foreground md:bottom-8 md:right-10 ${
          fading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        Skip
      </button>
    </div>
  )
}
