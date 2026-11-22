import type { FC, ReactNode } from 'react'
import type { GetStaticProps } from 'next'
import type { ProjectSummary } from '@/types'

import { getProjects } from '@/lib/content'
import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import { UmbraLink } from '@/components/generals/umbra-link'
import Gravity from '@/components/universe/gravity'
import { Beats } from '@/components/landing/home/beats'
import { ProjectScreen } from '@/components/landing/home/project-screen'
import { HOME_BEATS, HOME_LINE } from '@/constants/site'

interface HomeProps {
featured: Array<ProjectSummary>
}

const Home: FC<HomeProps> = ({ featured = [] }): ReactNode => {
return (
<Layout>
<Seo />

{/* Only the black hole, and two lines at the bottom of the frame */}
<section id='opening' data-camera='opening' className='relative h-[100svh] min-h-[520px]'>
<h1 className='sr-only'>
VOIDEN, a small motion and design studio
</h1>

<Gravity
as='p'
kind='text'
fall={false}
delay={1100}
className='display-serif absolute bottom-16 left-6 max-w-[16ch] text-[clamp(1.5rem,2.4vw,2.5rem)] leading-[1.05] text-foreground md:bottom-14 md:left-[7vw]'
>
{HOME_LINE}
</Gravity>

<Gravity
kind='text'
fall={false}
delay={1500}
className='label-caps absolute bottom-16 right-6 flex items-center gap-4 text-muted-foreground md:bottom-14 md:right-[7vw]'
>
Scroll

<span aria-hidden='true' className='relative block h-10 w-px overflow-hidden bg-foreground/10'>
<span className='umbra-scroll-line absolute inset-0 block bg-flare/70' />
</span>
</Gravity>
</section>

<Beats beats={HOME_BEATS} />

{featured.map((project, index) => (
<ProjectScreen key={project.id} project={project} index={index} />
))}

{/* The hole small and far away at the bottom, and one word */}
<section id='work' data-camera='end' className='relative flex h-[100svh] min-h-[520px] items-start justify-center pt-[24vh]'>
<Gravity kind='text' fall={false}>
<UmbraLink
href='/work'
className='display-serif amber-line block text-[clamp(7rem,27vw,30rem)] text-foreground transition-colors duration-700 hover:text-flare focus-visible:text-flare'
>
Work
</UmbraLink>
</Gravity>
</section>
</Layout>
)
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
try {
const projects = await getProjects()
const featured = projects.filter(project => project.featured).slice(0, 3)

return {
props: { featured: featured.length > 0 ? featured : projects.slice(0, 3) },
revalidate: 60
}
}
catch (error) {
console.error('Home content could not be loaded:', error)

return {
props: { featured: [] },
revalidate: 30
}
}
}

export default Home
