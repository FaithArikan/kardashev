import type { FC, ReactNode } from 'react'

import Head from 'next/head'
import Gravity from '@/components/universe/gravity'
import { UmbraLink } from '@/components/generals/umbra-link'
import { siteConfig } from '@/constants/site'

const NotFound: FC = (): ReactNode => {
return (
<main id='main' className='flex min-h-screen flex-col justify-center px-6 md:px-[7vw]'>
<Head>
<title>
{`Page not found - ${siteConfig.name}`}
</title>
</Head>

<Gravity as='h1' kind='text' fall={false} delay={200} className='display-serif max-w-[12ch] text-[clamp(3rem,8vw,8.5rem)] text-foreground'>
Nothing here.
</Gravity>

<Gravity kind='text' fall={false} delay={600} className='mt-10'>
<UmbraLink href='/' className='label-caps link-line text-muted-foreground transition-colors duration-500 hover:text-flare'>
{`Back to ${siteConfig.name}`}
</UmbraLink>
</Gravity>
</main>
)
}

export default NotFound
