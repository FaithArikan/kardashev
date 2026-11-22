import type { FC, ReactNode } from 'react'

import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import Gravity from '@/components/universe/gravity'
import { MessageLine } from '@/components/landing/contact/message-line'
import { COLOPHON, siteConfig } from '@/constants/site'

const LINKS = [
{ label: "Email", href: `mailto:${siteConfig.email}`, external: false },
...siteConfig.socials.map(social => ({ ...social, external: true }))
]

const Contact: FC = (): ReactNode => {
return (
<Layout>
<Seo
title="Contact"
description="Write to VOIDEN, a small motion and design studio. One of the six people in the room will answer."
/>

<h1 className='sr-only'>
Contact VOIDEN
</h1>

<section id='contact' className='relative flex min-h-[100svh] flex-col items-center justify-center pb-36 pt-28 md:pb-24 md:pt-24'>
<Gravity kind='block' fall={false} delay={500} className='w-full'>
<MessageLine />
</Gravity>

<footer className='absolute inset-x-0 bottom-12 flex flex-col gap-3 px-6 md:bottom-10 md:flex-row md:items-baseline md:justify-between md:px-10'>
<Gravity as='p' kind='text' fall={false} delay={1300} className='mono-note order-2 text-muted-foreground md:order-1'>
{COLOPHON}
</Gravity>

<Gravity as='ul' kind='text' fall={false} delay={1150} className='mono-note order-1 flex gap-6 md:order-2'>
{LINKS.map(link => (
<li key={link.label}>
<a
href={link.href}
{...(link.external ? { target: '_blank', rel: 'noreferrer' } : {})}
className='link-line text-foreground/75 transition-colors duration-500 hover:text-flare'
>
{link.label}
</a>
</li>
))}
</Gravity>
</footer>
</section>
</Layout>
)
}

export default Contact
