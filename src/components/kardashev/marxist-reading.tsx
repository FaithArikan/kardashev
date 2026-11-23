import type { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  MARXIST_SCENARIOS,
  MILESTONES,
  type ScenarioId
} from '@/lib/kardashev'

interface MarxistReadingProps {
  activeScenario: ScenarioId
  onScenarioChange: (scenario: ScenarioId) => void
}

export const MarxistReading: FC<MarxistReadingProps> = ({
  activeScenario,
  onScenarioChange
}): ReactNode => {
  const socialism = MARXIST_SCENARIOS.socialism
  const barbarism = MARXIST_SCENARIOS.barbarism

  return (
    <div className='space-y-14'>
      <div className='grid grid-cols-1 gap-8 border-b border-border/70 pb-10 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          <p className='label-caps mb-3 text-flare'>
            Historical Materialism &amp; Cosmic Scale
          </p>
          <h2 className='display-serif text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[1.03] text-foreground'>
            Kardashev Scale: A Marxist Reading
          </h2>
          <p className='mt-4 max-w-[58ch] text-base leading-relaxed text-muted-foreground'>
            The Kardashev scale only measures how many Watts a civilization consumes—it says nothing about <span className='text-foreground'>who controls</span> that energy or <span className='text-foreground'>whom it serves</span>. At Type 0.73, the decisive question is not physics, but property relations.
          </p>
        </div>

        <blockquote className='flex flex-col justify-between border-l border-flare/50 bg-flare/[0.04] p-6 lg:col-span-5'>
          <div>
            <p className='label-caps mb-2 text-flare'>
              Rosa Luxemburg’s Warning
            </p>
            <p className='display-serif text-[clamp(1.4rem,2.4vw,2rem)] italic leading-snug text-foreground'>
              “Socialism or barbarism.”
            </p>
          </div>
          <p className='mt-4 text-sm leading-relaxed text-muted-foreground'>
            The ecological and nuclear crises at Type 0.7 (the Great Filter) will either end in collective ruin or force humanity to socialize energy and production—otherwise capitalism exports class rule into the stars.
          </p>
        </blockquote>
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
        {[socialism, barbarism].map(scenario => {
          const isSocialism = scenario.id === 'socialism'
          const isSelected = activeScenario === scenario.id

          return (
            <article
              key={scenario.id}
              onClick={() => onScenarioChange(scenario.id)}
              className={cn(
                'cursor-pointer border p-7 transition-all duration-500 md:p-9',
                isSelected
                  ? isSocialism
                    ? 'border-flare/80 bg-flare/[0.06]'
                    : 'border-ember/80 bg-ember/[0.08]'
                  : 'border-border/60 bg-void/55 opacity-75 hover:opacity-100'
              )}
            >
              <div className='flex items-center justify-between gap-4'>
                <span
                  className={cn(
                    'label-caps text-[0.7rem]',
                    isSocialism ? 'text-flare' : 'text-ember'
                  )}
                >
                  {scenario.badge}
                </span>
                <span
                  className={cn(
                    'mono-note border px-2.5 py-1 text-[0.65rem]',
                    isSelected
                      ? isSocialism
                        ? 'border-flare/60 text-flare'
                        : 'border-ember/60 text-ember'
                      : 'border-border text-muted-foreground'
                  )}
                >
                  {isSelected ? 'Active Lens' : 'Select'}
                </span>
              </div>

              <h3 className='display-serif mt-4 text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.08] text-foreground'>
                {scenario.title}
              </h3>
              <p className='mono-note mt-1.5 text-xs text-muted-foreground'>
                {scenario.subtitle}
              </p>

              <p className='mt-5 text-[0.95rem] leading-relaxed text-foreground/85'>
                {scenario.description}
              </p>

              <ul className='mt-6 space-y-2.5 border-t border-border/50 pt-5'>
                {scenario.pillars.map((pillar, i) => (
                  <li key={i} className='flex items-start gap-3 text-sm text-muted-foreground'>
                    <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', isSocialism ? 'bg-flare' : 'bg-ember')} />
                    <span>{pillar}</span>
                  </li>
                ))}
              </ul>

              <p className='mono-note mt-6 text-[0.68rem] text-muted-foreground/80'>
                {scenario.reference}
              </p>
            </article>
          )
        })}
      </div>

      <div className='space-y-4'>
        <div className='flex flex-wrap items-baseline justify-between gap-2'>
          <h3 className='display-serif text-2xl text-foreground md:text-3xl'>
            Two Paths Across the Kardashev Types
          </h3>
          <span className='mono-note text-xs text-muted-foreground'>
            Same Wattage · Opposing Relations of Production
          </span>
        </div>

        <div className='divide-y divide-border/60 border border-border/70 bg-void/70'>
          {MILESTONES.map(m => (
            <div key={m.type} className='grid grid-cols-1 gap-6 p-6 lg:grid-cols-12'>
              <div className='lg:col-span-4'>
                <div className='flex items-baseline gap-3'>
                  <span className='display-serif text-2xl text-flare'>{m.type}</span>
                  <span className='mono-note text-xs text-muted-foreground'>{m.powerLabel}</span>
                </div>
                <p className='mt-1 font-medium text-foreground'>{m.title}</p>
                <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                  {m.summary}
                </p>
              </div>

              <div
                className={cn(
                  'border-l pl-4 lg:col-span-4 transition-opacity duration-300',
                  activeScenario === 'socialism'
                    ? 'border-flare/70 opacity-100'
                    : 'border-border/50 opacity-55'
                )}
              >
                <p className='label-caps mb-1.5 text-[0.65rem] text-flare'>
                  Socialism · Commons
                </p>
                <p className='text-sm leading-relaxed text-foreground/85'>
                  {m.socialism}
                </p>
              </div>

              <div
                className={cn(
                  'border-l pl-4 lg:col-span-4 transition-opacity duration-300',
                  activeScenario === 'barbarism'
                    ? 'border-ember/70 opacity-100'
                    : 'border-border/50 opacity-55'
                )}
              >
                <p className='label-caps mb-1.5 text-[0.65rem] text-ember'>
                  Cosmic Barbarism · Dystopia
                </p>
                <p className='text-sm leading-relaxed text-foreground/85'>
                  {m.barbarism}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
