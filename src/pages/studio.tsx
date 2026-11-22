import type { FC, ReactNode } from 'react'
import type { GetStaticProps } from 'next'
import type { TeamMember } from '@/types'

import { getTeam } from '@/lib/content'
import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import { Media } from '@/components/generals/media'
import Gravity from '@/components/universe/gravity'
import { CrewLine } from '@/components/landing/studio/crew-line'
import { STUDIO_LINES, STUDIO_NOTE, STUDIO_PHOTO } from '@/constants/site'

interface StudioProps {
team: Array<TeamMember>
}

const Studio: FC<StudioProps> = ({ team = [] }): ReactNode => {
return (
<Layout>
<Seo
title="Studio"
description="Six people in one room, making a few things for a long time. Open Tuesday to Friday."
/>

<section id='studio' className='relative min-h-[100svh] px-6 pb-28 pt-[20vh] md:px-[7vw] md:pb-0 md:pt-0'>
<div className='md:absolute md:left-[7vw] md:top-[29vh] md:w-[52vw]'>
<Gravity
as='h1'
kind='text'
fall={false}
delay={300}
className='display-serif text-[clamp(2.75rem,5vw,6.25rem)] text-foreground'
>
{STUDIO_LINES.map((line, index) => (
<span key={line} className='md:block'>
{line}
{index < STUDIO_LINES.length - 1 && ' '}
</span>
))}
</Gravity>

{team.length > 0 && (
<Gravity kind='text' fall={false} delay={900} className='mt-[7vh]'>
<CrewLine team={team} />
</Gravity>
)}
</div>

<Gravity
kind='image'
fall={false}
delay={500}
className='relative mt-[9vh] aspect-[2/3] w-full overflow-hidden bg-umber/15 md:absolute md:right-[7vw] md:top-[15vh] md:mt-0 md:w-[min(27vw,46vh)]'
>
<Media
src={STUDIO_PHOTO.src}
alt={STUDIO_PHOTO.alt}
sizes='(min-width: 768px) 27vw, 100vw'
preload
grade='right'
/>
</Gravity>

<Gravity
as='p'
kind='text'
fall={false}
delay={1300}
className='mono-note mt-12 text-muted-foreground md:absolute md:bottom-12 md:left-[7vw] md:mt-0'
>
{STUDIO_NOTE}
</Gravity>
</section>
</Layout>
)
}

export const getStaticProps: GetStaticProps<StudioProps> = async () => {
try {
return {
props: { team: await getTeam() },
revalidate: 60
}
}
catch (error) {
console.error('Studio content could not be loaded:', error)

return {
props: { team: [] },
revalidate: 30
}
}
}

export default Studio
