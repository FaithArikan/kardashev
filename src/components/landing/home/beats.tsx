import type { FC, ReactNode } from 'react'

import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { ensureMotion, prefersReducedMotion } from '@/lib/universe/motion'

interface BeatsProps {
beats: Array<string>
}

// Three short beats held on one screen, each replacing the last as the visitor scrolls,
// while the camera drifts closer to the hole behind them
export const Beats: FC<BeatsProps> = ({ beats }): ReactNode => {
const scopeRef = useRef<HTMLElement>(null)

useGSAP(() => {
const gsap = ensureMotion()
const scope = scopeRef.current

if (!scope) return

const lines = gsap.utils.toArray<HTMLElement>('[data-beat]', scope)

if (lines.length === 0) return

const reduced = prefersReducedMotion()
const hidden = reduced
? { autoAlpha: 0 }
: { autoAlpha: 0, x: 0, scaleX: 1.04, scaleY: 0.9, filter: 'blur(14px) brightness(1.6)' }
const shown = reduced
? { autoAlpha: 1 }
: { autoAlpha: 1, x: 0, scaleX: 1, scaleY: 1, filter: 'blur(0px) brightness(1)' }
const gone = reduced
? { autoAlpha: 0 }
: { autoAlpha: 0, x: 28, scaleX: 1.08, scaleY: 0.95, filter: 'blur(6px) brightness(0.35)' }

gsap.set(lines, { ...hidden, transformOrigin: 'left center' })

const timeline = gsap.timeline({
defaults: { ease: 'none' },
scrollTrigger: {
trigger: scope,
start: 'top top',
end: 'bottom bottom',
scrub: 0.9
}
})

const span = 1 / lines.length

lines.forEach((line, index) => {
const start = index * span
const last = index === lines.length - 1

timeline.to(line, { ...shown, duration: span * 0.3, ease: 'power1.out' }, start + span * 0.04)
timeline.to(line, { ...gone, duration: span * (last ? 0.12 : 0.24), ease: 'power1.in' }, start + span * (last ? 0.86 : 0.7))
})
}, { scope: scopeRef, dependencies: [beats.length] })

return (
<section ref={scopeRef} id='beats' aria-label='What we keep to' className='relative h-[360vh]'>
<div aria-hidden='true' data-camera='beat1' className='pointer-events-none absolute inset-x-0 top-0 h-1/3' />
<div aria-hidden='true' data-camera='beat2' className='pointer-events-none absolute inset-x-0 top-1/3 h-1/3' />
<div aria-hidden='true' data-camera='beat3' className='pointer-events-none absolute inset-x-0 top-2/3 h-1/3' />

<div className='sticky top-0 grid h-[100svh] items-center overflow-hidden px-6 md:px-[7vw]'>
{beats.map(beat => (
<p
key={beat}
data-beat=''
className='display-serif col-start-1 row-start-1 max-w-[11ch] leading-[1.08] text-[clamp(3rem,7.4vw,8.5rem)] text-foreground opacity-0 md:max-w-[12ch]'
>
{beat}
</p>
))}
</div>
</section>
)
}
