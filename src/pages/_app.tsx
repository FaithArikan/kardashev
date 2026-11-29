import '@/styles/globals.css'

import type { FC, ReactNode } from 'react'
import type { AppProps } from 'next/app'

import Head from 'next/head'
import { useEffect, useMemo, useState } from 'react'
import { Cormorant_Garamond, IBM_Plex_Mono, Manrope } from 'next/font/google'
import { primeUniverse } from '@/lib/universe/store'
import { isAllowedHost } from '@/lib/game/host-guard'
import BlackHoleCanvas from '@/components/universe/black-hole-canvas'
import Cursor from '@/components/universe/cursor'
import Grain from '@/components/universe/grain'
import { Intro } from '@/components/universe/intro'
import { PageTransition } from '@/components/universe/page-transition'
import { MenuContext } from '@/components/generals/menu-context'
import { SiteHeader } from '@/components/generals/site-header'
import { MenuOverlay } from '@/components/generals/menu-overlay'

const sans = Manrope({
subsets: ['latin', 'latin-ext']
})

// Light, cinematic garalde for every headline, used at weight 300
const heading = Cormorant_Garamond({
subsets: ['latin', 'latin-ext'],
weight: ['300', '400'],
style: ['normal', 'italic']
})

const mono = IBM_Plex_Mono({
subsets: ['latin', 'latin-ext'],
weight: ['400', '500']
})

const fontVariables = `:root{--font-app-sans:${sans.style.fontFamily};--font-app-mono:${mono.style.fontFamily};--font-app-heading:${heading.style.fontFamily};--font-app-serif:${heading.style.fontFamily}}`

const App: FC<AppProps> = ({ Component, pageProps, router }): ReactNode => {
const [menuOpen, setMenuOpen] = useState(false)
const [hostBlocked, setHostBlocked] = useState(false)
const menu = useMemo(() => ({ open: menuOpen, setOpen: setMenuOpen }), [menuOpen])
const initialPath = router.asPath

useEffect(() => {
if (!isAllowedHost()) {
setHostBlocked(true)
return
}
primeUniverse(initialPath)
}, [initialPath])

if (hostBlocked) {
return (
<main className='flex min-h-[100svh] flex-col items-center justify-center bg-black px-6 text-center text-foreground'>
<p className='label-caps text-[0.65rem] text-flare'>Ozymandias Studio</p>
<h1 className='display-serif mt-3 text-3xl text-foreground sm:text-4xl'>
Play the official release
</h1>
<p className='mt-3 max-w-md text-sm text-muted-foreground'>
This build only runs on ozymandias.games and itch.io.
</p>
<div className='mt-6 flex flex-wrap justify-center gap-3'>
<a
href='https://ozymandiasgames.itch.io/'
target='_blank'
rel='noreferrer'
className='label-caps border border-flare/60 bg-flare/10 px-5 py-2.5 text-[0.65rem] text-flare hover:bg-flare/20'
>
itch.io →
</a>
<a
href='https://ozymandias.games'
target='_blank'
rel='noreferrer'
className='label-caps border border-border px-5 py-2.5 text-[0.65rem] text-foreground/80 hover:border-foreground/50'
>
ozymandias.games →
</a>
</div>
</main>
)
}

return (
<div className='h-full overflow-x-clip font-sans'>
<Head>
<style dangerouslySetInnerHTML={{ __html: fontVariables }} />
<meta name='viewport' content='width=device-width, initial-scale=1, viewport-fit=cover' />
<meta name='theme-color' content='#000000' />
</Head>

<MenuContext.Provider value={menu}>
<BlackHoleCanvas />
<Intro />
<PageTransition Component={Component} pageProps={pageProps} />
<SiteHeader />
<MenuOverlay />
<Cursor />
<Grain />
</MenuContext.Provider>
</div>
)
}

export default App
