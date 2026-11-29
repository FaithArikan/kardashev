import type { FC, ReactNode } from 'react'

import { Seo } from '@/components/generals/seo'
import { GameScreen } from '@/components/game/game-screen'

const PlayPage: FC = (): ReactNode => {
    return (
        <>
            <Seo
                title='Kardashev: Socialism or Barbarism'
                description='Kardashev Scale idler: guide humanity from Earth through the Moon, Mars, the Sun, and Sagittarius A*.'
            />
            <GameScreen />
        </>
    )
}

export default PlayPage
