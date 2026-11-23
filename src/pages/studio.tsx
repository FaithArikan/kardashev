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
        <a
          href={REDIRECT_URL}
          aria-label='Open ozymandias.games'
          className={`flex items-center justify-center transition-opacity ${
            visible
              ? 'opacity-100 duration-700'
              : 'pointer-events-none opacity-0 duration-150'
          }`}
        >
          <video
            ref={videoRef}
            src='/videos/ozymandias-logo.mp4'
            muted
            playsInline
            loop
            className='w-[min(62vw,420px)] max-w-full cursor-pointer mix-blend-screen'
          />
        </a>

        <a
          href={REDIRECT_URL}
          className={`mono-note link-line absolute bottom-10 text-xs tracking-widest text-muted-foreground transition-all hover:text-flare ${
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
