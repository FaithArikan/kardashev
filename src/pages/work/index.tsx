import type { FC, ReactNode } from 'react'
import type { GetStaticProps } from 'next'
import type { ProjectSummary } from '@/types'

import { getProjects } from '@/lib/content'
import { pad } from '@/lib/format'
import { Seo } from '@/components/generals/seo'
import { Layout } from '@/components/generals/layout'
import Gravity from '@/components/universe/gravity'
import { WorkList } from '@/components/landing/work/work-list'

interface WorkProps {
projects: Array<ProjectSummary>
}

const Work: FC<WorkProps> = ({ projects = [] }): ReactNode => {
return (
<Layout>
<Seo
title="Work"
description="Eight things VOIDEN made between 2023 and 2026: identities, title sequences, posters, an installation and websites."
/>

<section id='work' className='px-6 pb-[24vh] pt-[18vh] md:px-[7vw] md:pt-[20vh]'>
<Gravity as='h1' kind='text' fall={false} delay={300} className='label-caps mb-[5vh] flex gap-4 text-muted-foreground'>
Work

<span className='tabular-nums text-foreground/40'>
{pad(projects.length)}
</span>
</Gravity>

{projects.length > 0 ? (
<WorkList projects={projects} />
) : (
<p className='display-serif max-w-[18ch] text-[clamp(2rem,4vw,3.5rem)] text-muted-foreground'>
The work is being put back in order. Please look again in a moment.
</p>
)}
</section>
</Layout>
)
}

export const getStaticProps: GetStaticProps<WorkProps> = async () => {
try {
return {
props: { projects: await getProjects() },
revalidate: 60
}
}
catch (error) {
console.error('Work could not be loaded:', error)

return {
props: { projects: [] },
revalidate: 30
}
}
}

export default Work
