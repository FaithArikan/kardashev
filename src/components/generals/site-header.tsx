import type { FC, MouseEvent, ReactNode } from 'react'

import { useRouter } from 'next/router'
import { cn } from '@/lib/utils'
import { UmbraLink } from '@/components/generals/umbra-link'
import { useMenu } from '@/components/generals/menu-context'

export const SiteHeader: FC = (): ReactNode => {
    const { open, setOpen } = useMenu()
    const router = useRouter()
    const isPlay = router.pathname === '/play'

    if (process.env.NEXT_PUBLIC_ITCH_BUILD === '1') return null

    const onSectionClick = (sectionId: string) => (event: MouseEvent<HTMLAnchorElement>): void => {
        if (router.pathname !== '/') return

        event.preventDefault()
        window.dispatchEvent(new CustomEvent('kardashev:navigate-section', { detail: sectionId }))
    }

    return (
        <header
            className={cn(
                'pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between px-6 pt-6 transition-opacity duration-500 md:px-10 md:pt-8',
                open && 'opacity-0'
            )}
        >
            <a
                href='#main'
                className='label-caps pointer-events-auto absolute left-6 top-14 -translate-y-24 bg-void px-3 py-2 text-flare focus:translate-y-0 md:left-10'
            >
                Skip to content
            </a>

            <UmbraLink
                href='/'
                aria-label='Kardashev Scale, back to top'
                onClick={onSectionClick('hero')}
                className='label-caps pointer-events-auto text-[0.75rem] tracking-[0.42em] text-flare transition-opacity duration-500 hover:opacity-70'
            >
                KARDASHEV
            </UmbraLink>

            <nav aria-label='In-page navigation' className='pointer-events-auto flex items-center gap-3.5 sm:gap-6'>
                <UmbraLink
                    href='/play'
                    className={cn(
                        'label-caps link-line transition-colors',
                        isPlay ? 'text-flare' : 'text-flare/90 hover:text-flare'
                    )}
                >
                    Play
                </UmbraLink>
                {!isPlay && (
                    <>
                        <a
                            href='/#grafik'
                            onClick={onSectionClick('grafik')}
                            className='label-caps link-line text-foreground/75 transition-colors hover:text-flare'
                        >
                            Chart
                        </a>
                        <a
                            href='/#marksist-okuma'
                            onClick={onSectionClick('marksist-okuma')}
                            className='label-caps link-line text-foreground/75 transition-colors hover:text-flare'
                        >
                            Socialism or Barbarism
                        </a>
                    </>
                )}
                <button
                    type='button'
                    onClick={() => setOpen(true)}
                    aria-haspopup='dialog'
                    aria-expanded={open}
                    tabIndex={open ? -1 : 0}
                    className='label-caps link-line text-flare'
                >
                    Menu
                </button>
            </nav>
        </header>
    )
}
