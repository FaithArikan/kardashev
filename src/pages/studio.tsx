import type { FC, ReactNode } from 'react'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import { useMenu } from '@/components/generals/menu-context'

const REDIRECT_URL = 'https://ozymandias.games'

const Studio: FC = (): ReactNode => {
  const router = useRouter()
  const { open: menuOpen } = useMenu()
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const onRouteStart = (): void => {
      setLeaving(true)
      setVisible(false)
      videoRef.current?.pause()
    }

    router.events.on('routeChangeStart', onRouteStart)
    return () => router.events.off('routeChangeStart', onRouteStart)
  }, [router.events])

  useEffect(() => {
    if (menuOpen || leaving) {
      setVisible(false)
      videoRef.current?.pause()
      return
    }

    const timer = window.setTimeout(() => {
      setVisible(true)
      videoRef.current?.play().catch(() => undefined)
    }, 500)

    return () => window.clearTimeout(timer)
  }, [menuOpen, leaving])

  return (
    <Layout>
      <Seo
        title='Studio'
        description='Ozymandias Studio — Visit ozymandias.games'
      />

      <section
        id='studio'
        className='relative flex h-[100svh] min-h-[520px] flex-col items-center justify-center px-6'
      >
        {/* Keep opacity off the anchor wrapper so it never creates an isolated stacking context over mix-blend-screen */}
        <a
          href={REDIRECT_URL}
          aria-label='Open ozymandias.games'
          className={`flex items-center justify-center ${
            visible ? '' : 'pointer-events-none'
          }`}
        >
          <video
            ref={videoRef}
            src='/videos/ozymandias-logo.mp4'
            muted
            playsInline
            loop
            style={{
              WebkitMaskImage: 'radial-gradient(closest-side, #000 62%, transparent 98%)',
              maskImage: 'radial-gradient(closest-side, #000 62%, transparent 98%)'
            }}
            className={`w-[min(54vw,320px)] max-w-full cursor-pointer rounded-full mix-blend-screen transition-opacity md:w-[min(66vw,480px)] ${
              visible
                ? 'opacity-100 duration-700'
                : 'opacity-0 duration-150'
            }`}
          />
        </a>

        <a
          href={REDIRECT_URL}
          className={`mono-note link-line absolute bottom-10 text-xs tracking-widest text-flare [text-shadow:0_1px_10px_rgba(0,0,0,0.95),0_0_24px_rgba(0,0,0,0.9)] transition-all hover:opacity-80 ${
            visible ? 'opacity-100 duration-700' : 'pointer-events-none opacity-0 duration-150'
          }`}
        >
          ozymandias.games →
        </a>
      </section>
    </Layout>
  )
}

export default Studio
