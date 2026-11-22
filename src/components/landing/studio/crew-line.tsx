import type { FC, ReactNode } from 'react'
import type { TeamMember } from '@/types'

import { useState } from 'react'
import { cn } from '@/lib/utils'

interface CrewLineProps {
team: Array<TeamMember>
}

// Six names in one quiet line. Pointing at a name, or tapping it, shows the role beneath it.
export const CrewLine: FC<CrewLineProps> = ({ team }): ReactNode => {
const [open, setOpen] = useState<string | null>(null)

return (
<ul aria-label='The six people in the room' className='flex flex-wrap items-baseline gap-y-10 font-sans text-[0.8125rem] tracking-[0.02em]'>
{team.map((member, index) => (
<li key={member.id} className='flex items-baseline'>
{index > 0 && (
<span aria-hidden='true' className='mx-3 text-foreground/25'>
·
</span>
)}

<span className='group/name relative'>
<button
type='button'
onClick={() => setOpen(current => (current === member.id ? null : member.id))}
className={cn(
'whitespace-nowrap transition-colors duration-500 hover:text-flare focus-visible:text-flare',
open === member.id ? 'text-flare' : 'text-foreground/80'
)}
>
{member.name}
</button>

<span
className={cn(
'pointer-events-none absolute left-0 top-full mt-2 whitespace-nowrap text-[0.75rem] text-muted-foreground transition-opacity duration-500 group-hover/name:opacity-100 group-focus-within/name:opacity-100',
open === member.id ? 'opacity-100' : 'opacity-0'
)}
>
{member.role}
</span>
</span>
</li>
))}
</ul>
)
}
