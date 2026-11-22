import type { FC, ReactNode } from 'react'
import type { ProjectSummary } from '@/types'

import { Media } from '@/components/generals/media'
import { UmbraLink } from '@/components/generals/umbra-link'
import Gravity from '@/components/universe/gravity'

interface ProjectScreenProps {
project: ProjectSummary
index: number
}

// One project per screen: a large still on the right, its name in huge serif across the
// still's left edge, the year in small type beneath
export const ProjectScreen: FC<ProjectScreenProps> = ({ project, index }): ReactNode => {
return (
<section
id={`work-${project.slug}`}
data-camera={`work${index + 1}`}
aria-label={project.title}
className='relative flex min-h-[100svh] items-center py-[12vh]'
>
<UmbraLink
href={`/work/${project.slug}`}
aria-label={`${project.title}, ${project.year}`}
className='group relative flex w-full flex-col md:flex-row md:items-end md:justify-end md:pr-[7vw]'
>
<Gravity
kind='image'
className='relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-umber/15 md:order-2 md:h-[min(76vh,58vw)] md:w-auto'
>
{project.cover && (
<Media
src={project.cover}
alt={project.coverAlt || project.title}
sizes='(min-width: 768px) 46vw, 100vw'
grade='right'
className='transition-[scale,filter] duration-[1800ms] ease-[cubic-bezier(0.25,0.1,0.15,1)] group-hover:scale-[1.025] group-hover:brightness-95'
/>
)}
</Gravity>

<div className='relative z-10 -mt-[0.42em] px-6 text-[clamp(3.5rem,10vw,11rem)] md:order-1 md:-mr-[9vw] md:mb-[9vh] md:mt-0 md:px-0 md:text-right'>
<Gravity as='h2' kind='text' delay={250} className='display-serif text-foreground transition-colors duration-700 group-hover:text-flare'>
{project.title}
</Gravity>

<Gravity kind='text' delay={450} className='mono-note mt-4 text-muted-foreground md:mt-5'>
{project.year}
</Gravity>
</div>
</UmbraLink>
</section>
)
}
