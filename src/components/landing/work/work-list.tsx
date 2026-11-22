import type { FC, ReactNode } from 'react'
import type { ProjectSummary } from '@/types'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { setBoost } from '@/lib/universe/store'
import { Media } from '@/components/generals/media'
import { UmbraLink } from '@/components/generals/umbra-link'
import Gravity from '@/components/universe/gravity'

interface WorkListProps {
projects: Array<ProjectSummary>
}

// Eight names, stacked. Pointing at one dims the rest, brings its still into focus on the
// right, and lets the hole's glow rise a little behind it. On touch, a tap simply opens it.
export const WorkList: FC<WorkListProps> = ({ projects }): ReactNode => {
const [active, setActive] = useState<number | null>(null)

useEffect(() => {
setBoost(active === null ? 0 : 1)
}, [active])

useEffect(() => () => setBoost(0), [])

return (
<>
<ul onMouseLeave={() => setActive(null)} className='md:w-[52vw]'>
{projects.map((project, index) => (
<li key={project.id}>
<Gravity kind='text' delay={index * 70}>
<UmbraLink
href={`/work/${project.slug}`}
onMouseEnter={() => setActive(index)}
onFocus={() => setActive(index)}
onBlur={() => setActive(null)}
className={cn(
'flex items-baseline justify-between gap-6 py-[1.6vh] transition-[opacity,color] duration-700 md:py-[1.8vh]',
active === index ? 'text-flare' : 'text-foreground',
active !== null && active !== index && 'opacity-20'
)}
>
<span className='display-serif text-[clamp(2.6rem,6.6vw,7.25rem)]'>
{project.title}
</span>

<span className='mono-note shrink-0 tabular-nums text-muted-foreground'>
{project.year}
</span>
</UmbraLink>
</Gravity>
</li>
))}
</ul>

<div
aria-hidden='true'
className='pointer-events-none fixed right-[6vw] top-1/2 hidden aspect-[4/5] w-[min(32vw,60vh)] -translate-y-1/2 md:block'
>
{projects.map((project, index) => project.cover && (
<div
key={project.id}
data-active={active === index ? 'true' : 'false'}
className='umbra-still absolute inset-0 overflow-hidden bg-umber/15'
>
<Media
src={project.cover}
alt=''
sizes='32vw'
grade='right'
/>
</div>
))}
</div>
</>
)
}
