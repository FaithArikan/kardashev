import type { FC, ReactNode } from 'react'

import { useEffect, useMemo, useState } from 'react'
import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import { UmbraLink } from '@/components/generals/umbra-link'
import { ProjectionChart } from '@/components/kardashev/projection-chart'
import { MarxistReading } from '@/components/kardashev/marxist-reading'
import {
  EPOCH_MS,
  GROWTH_PRESETS,
  estimateYearForKardashev,
  getLiveKardashev,
  type GrowthPresetId,
  type ScenarioId
} from '@/lib/kardashev'

const BLOCKED_SCROLL_KEYS = new Set(['ArrowDown', 'PageDown', 'Space', ' ', 'End'])

const Home: FC = (): ReactNode => {
  const [growthId, setGrowthId] = useState<GrowthPresetId>('historical')
  const [activeScenario, setActiveScenario] = useState<ScenarioId>('socialism')
  const [nowMs, setNowMs] = useState<number>(EPOCH_MS)
  const [revealed, setRevealed] = useState<boolean>(false)

  const preset = useMemo(
    () => GROWTH_PRESETS.find(p => p.id === growthId) ?? GROWTH_PRESETS[1],
    [growthId]
  )

  useEffect(() => {
    // If intro overlay is no longer present (e.g. client-side route return), reveal immediately
    if (!document.getElementById('umbra-intro')) {
      setRevealed(true)
    }

    const onIntroDone = (): void => setRevealed(true)
    window.addEventListener('kardashev:intro-done', onIntroDone)

    setNowMs(Date.now())
    const interval = window.setInterval(() => {
      setNowMs(Date.now())
    }, 150)

    return () => {
      window.removeEventListener('kardashev:intro-done', onIntroDone)
      window.clearInterval(interval)
    }
  }, [])

  // Lock page scrolling on the hero so visitors only descend via the top-right navigation
  useEffect(() => {
    const root = document.documentElement
    let navigatingDown = false
    let unlockTimer = 0
    let lockTimer = 0

    const lockHero = (): void => {
      root.setAttribute('data-hero-lock', 'true')
    }

    const unlockHero = (): void => {
      root.removeAttribute('data-hero-lock')
    }

    const isLocked = (): boolean => root.getAttribute('data-hero-lock') === 'true'

    const initialHash = window.location.hash.replace('#', '')
    if (initialHash && initialHash !== 'hero') {
      unlockHero()
    } else if (window.scrollY < 10) {
      lockHero()
    }

    const onWheel = (event: WheelEvent): void => {
      if (isLocked()) event.preventDefault()
    }

    const onTouchMove = (event: TouchEvent): void => {
      if (isLocked()) event.preventDefault()
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (isLocked() && BLOCKED_SCROLL_KEYS.has(event.key)) {
        event.preventDefault()
      }
    }

    const onScroll = (): void => {
      if (!navigatingDown && window.scrollY <= 2) {
        lockHero()
      }
    }

    const onNavigateSection = (event: Event): void => {
      const sectionId = (event as CustomEvent<string>).detail

      window.clearTimeout(unlockTimer)
      window.clearTimeout(lockTimer)

      if (sectionId === 'hero') {
        navigatingDown = false
        unlockHero()
        window.scrollTo({ top: 0, behavior: 'smooth' })
        lockTimer = window.setTimeout(() => {
          if (window.scrollY <= 4) lockHero()
        }, 700)
        return
      }

      const target = document.getElementById(sectionId)
      if (!target) return

      navigatingDown = true
      unlockHero()
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      unlockTimer = window.setTimeout(() => {
        navigatingDown = false
      }, 900)
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('kardashev:navigate-section', onNavigateSection)

    return () => {
      window.clearTimeout(unlockTimer)
      window.clearTimeout(lockTimer)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('kardashev:navigate-section', onNavigateSection)
      unlockHero()
    }
  }, [])

  const live = useMemo(
    () => getLiveKardashev(nowMs, preset.rate),
    [nowMs, preset.rate]
  )

  const yearTip1 = useMemo(
    () => estimateYearForKardashev(1.0, preset.rate),
    [preset.rate]
  )

  const fullK = live.k.toFixed(12)
  const mainPart = fullK.slice(0, 8)
  const tailPart = fullK.slice(8)

  return (
    <Layout>
      <Seo
        title='Socialism or Barbarism · Kardashev Scale'
        description='Humanity’s live position on the Kardashev scale, Type I–III timeline projections, and Rosa Luxemburg’s warning: Socialism or Barbarism.'
      />

      {/* Hero: Black hole luminous in the lower middle,
          with the giant live Kardashev number morphing in after loading */}
      <section
        id='hero'
        data-camera='hero'
        className='relative flex h-[100svh] min-h-[560px] flex-col items-center justify-start px-4 pt-[11vh] text-center sm:px-6 md:pt-[10vh]'
      >
        <div
          className={`flex flex-col items-center transition-all duration-700 ease-out ${
            revealed ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-95 opacity-0'
          }`}
        >
          <p className='label-caps mb-3 text-[0.62rem] text-muted-foreground sm:text-[0.6875rem]'>
            Kardashev Scale · Live Position · Type 0
          </p>

          <h1 className='display-serif pointer-events-none select-none flex flex-nowrap items-baseline justify-center whitespace-nowrap tabular-nums leading-[0.94] text-foreground'>
            <span className='text-[clamp(3rem,13.8vw,15.5rem)] tracking-tight'>
              {mainPart}
            </span>
            <span className='ml-1.5 font-mono text-[clamp(0.95rem,2.4vw,2.6rem)] font-normal tracking-normal text-flare/90 sm:ml-2 md:ml-4'>
              {tailPart}
            </span>
          </h1>

          <div className='mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[0.7rem] text-muted-foreground sm:gap-x-6 sm:text-xs md:mt-14'>
            <span className='font-mono tabular-nums text-foreground/90'>
              ~{live.terawatts.toFixed(4)} TW
            </span>
            <span aria-hidden='true' className='text-foreground/25'>
              ·
            </span>
            <span className='font-mono tabular-nums'>
              Type I Target: <span className='text-flare'>~{yearTip1}</span>
            </span>
          </div>

          <div className='mt-7 flex items-center justify-center md:mt-9'>
            <UmbraLink
              href='/play'
              className='label-caps border border-flare/45 bg-void/65 px-7 py-3 text-flare backdrop-blur-sm transition-all duration-500 hover:border-flare hover:bg-flare/10'
            >
              Enter Simulation · Play →
            </UmbraLink>
          </div>
        </div>
      </section>

      {/* Section 2: Projection Chart */}
      <section
        id='grafik'
        data-camera='chart'
        className='relative mx-auto max-w-6xl px-4 py-[10vh] sm:px-6 md:px-[5vw] md:py-[14vh]'
      >
        <ProjectionChart
          activeScenario={activeScenario}
          growthId={growthId}
          onGrowthChange={setGrowthId}
        />
      </section>

      {/* Section 3: Marxist Reading (Socialism or Barbarism) */}
      <section
        id='marksist-okuma'
        data-camera='marxist'
        className='relative mx-auto max-w-6xl px-4 pb-12 pt-[4vh] sm:px-6 md:px-[5vw] md:pb-16 md:pt-[6vh]'
      >
        <MarxistReading
          activeScenario={activeScenario}
          onScenarioChange={setActiveScenario}
        />
      </section>

      <footer className='relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 border-t border-border/60 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 md:px-[5vw]'>
        <p className='mono-note'>
          Kardashev Scale — “Socialism or Barbarism”
        </p>
        <a
          href='#hero'
          onClick={event => {
            event.preventDefault()
            window.dispatchEvent(new CustomEvent('kardashev:navigate-section', { detail: 'hero' }))
          }}
          className='label-caps link-line text-flare'
        >
          Back to Top ↑
        </a>
      </footer>
    </Layout>
  )
}

export default Home
