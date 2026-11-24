import type { FC, ReactNode } from 'react'

import Head from 'next/head'
import Gravity from '@/components/universe/gravity'
import { UmbraLink } from '@/components/generals/umbra-link'
import { siteConfig } from '@/constants/site'

const ServerError: FC = (): ReactNode => {
return (
<main id='main' className='flex min-h-screen flex-col justify-center px-6 md:px-[7vw]'>
<Head>
<title>
{`Something went wrong - ${siteConfig.name}`}
</title>
</Head>

<Gravity as='h1' kind='text' fall={false} delay={200} className='display-serif max-w-[12ch] text-[clamp(3rem,8vw,8.5rem)] text-foreground'>
The signal was lost.
</Gravity>

<Gravity as='p' kind='text' fall={false} delay={500} className='mono-note mt-8 text-muted-foreground'>
Please try again in a moment.
</Gravity>

<Gravity kind='text' fall={false} delay={700} className='mt-10'>
<UmbraLink href='/' className='label-caps link-line text-muted-foreground transition-colors duration-500 hover:text-flare'>
{`Back to ${siteConfig.name}`}
</UmbraLink>
</Gravity>
</main>
)
}

export default ServerError
