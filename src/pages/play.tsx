import type { FC, ReactNode } from 'react'

import { Seo } from '@/components/generals/seo'
import { GameScreen } from '@/components/game/game-screen'

const PlayPage: FC = (): ReactNode => {
    return (
        <>
            <Seo
                title='Play · Socialism or Barbarism'
                description='Interactive Kardashev Scale idler: guide humanity from Earth through the Moon, Mars, the Sun, and Sagittarius A* — Socialism or Barbarism.'
            />
            <GameScreen />
        </>
    )
}

export default PlayPage
