import type { FC, ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import {
  GROWTH_PRESETS,
  HISTORICAL_POINTS,
  MILESTONES,
  estimateYearForKardashev,
  type GrowthPresetId,
  type ScenarioId
} from '@/lib/kardashev'

interface ProjectionChartProps {
  activeScenario: ScenarioId
  growthId: GrowthPresetId
  onGrowthChange: (id: GrowthPresetId) => void
}

interface ChartNode {
  id: string
  x: number
  y: number
  k: number
  yearLabel: string
  title: string
  power: string
  note: string
  kind: 'history' | 'now' | 'milestone'
}

const SVG_W = 920
const SVG_H = 380
const PAD_L = 74
const PAD_R = 44
const PAD_T = 36
const PAD_B = 54
const PLOT_W = SVG_W - PAD_L - PAD_R
const PLOT_H = SVG_H - PAD_T - PAD_B

const kToY = (k: number): number => {
  const minK = 0.5
  const maxK = 3.15
  const norm = (k - minK) / (maxK - minK)
  return PAD_T + PLOT_H * (1 - norm)
}

const fracToX = (frac: number): number => PAD_L + PLOT_W * frac

export const ProjectionChart: FC<ProjectionChartProps> = ({
  activeScenario,
  growthId,
  onGrowthChange
}): ReactNode => {
  const preset = useMemo(
    () => GROWTH_PRESETS.find(p => p.id === growthId) ?? GROWTH_PRESETS[1],
    [growthId]
  )

  const yearI = useMemo(() => estimateYearForKardashev(1.0, preset.rate), [preset.rate])
  const yearII = useMemo(() => estimateYearForKardashev(2.0, preset.rate), [preset.rate])
  const yearIII = useMemo(() => estimateYearForKardashev(3.0, preset.rate), [preset.rate])

  const nodes: Array<ChartNode> = useMemo(() => {
    const histPositions = [0.02, 0.1, 0.17, 0.26]
    const historyNodes: Array<ChartNode> = HISTORICAL_POINTS.map((pt, idx) => ({
      id: `hist-${pt.year}`,
      x: fracToX(histPositions[idx]),
      y: kToY(pt.k),
      k: pt.k,
      yearLabel: String(pt.year),
      title: pt.label,
      power: pt.detail.split('·')[0].trim(),
      note: pt.detail,
      kind: pt.year === 2026 ? 'now' : 'history'
    }))

    const futureNodes: Array<ChartNode> = [
      {
        id: 'tip-1',
        x: fracToX(0.47),
        y: kToY(1.0),
        k: 1.0,
        yearLabel: `~${yearI}`,
        title: 'Type I · Planetary',
        power: '10¹⁶ W (10,000 TW)',
        note: activeScenario === 'socialism' ? MILESTONES[0].socialism : MILESTONES[0].barbarism,
        kind: 'milestone'
      },
      {
        id: 'tip-2',
        x: fracToX(0.71),
        y: kToY(2.0),
        k: 2.0,
        yearLabel: `~${yearII}`,
        title: 'Type II · Stellar',
        power: '10²⁶ W (Dyson Swarm)',
        note: activeScenario === 'socialism' ? MILESTONES[1].socialism : MILESTONES[1].barbarism,
        kind: 'milestone'
      },
      {
        id: 'tip-3',
        x: fracToX(0.95),
        y: kToY(3.0),
        k: 3.0,
        yearLabel: `~${yearIII}+`,
        title: 'Type III · Galactic',
        power: '10³⁶ W (Milky Way)',
        note: `${activeScenario === 'socialism' ? MILESTONES[2].socialism : MILESTONES[2].barbarism} (Physical expansion across the galaxy is bounded by the speed of light and may require ~100,000+ years.)`,
        kind: 'milestone'
      }
    ]

    return [...historyNodes, ...futureNodes]
  }, [yearI, yearII, yearIII, activeScenario])

  const [selectedId, setSelectedId] = useState<string>('tip-1')
  const activeNode = nodes.find(n => n.id === selectedId) ?? nodes[4]

  const nowNode = nodes[3]
  const tip1Node = nodes[4]
  const tip2Node = nodes[5]
  const tip3Node = nodes[6]

  const historyPath = `M ${nodes[0].x} ${nodes[0].y} L ${nodes[1].x} ${nodes[1].y} L ${nodes[2].x} ${nodes[2].y} L ${nowNode.x} ${nowNode.y}`

  const socialismPath = `M ${nowNode.x} ${nowNode.y} C ${nowNode.x + 70} ${nowNode.y - 18}, ${tip1Node.x - 60} ${tip1Node.y + 12}, ${tip1Node.x} ${tip1Node.y} S ${tip2Node.x - 80} ${tip2Node.y + 20}, ${tip2Node.x} ${tip2Node.y} S ${tip3Node.x - 80} ${tip3Node.y + 15}, ${tip3Node.x} ${tip3Node.y}`

  const barbarismPath = `M ${nowNode.x} ${nowNode.y} L ${nowNode.x + 55} ${nowNode.y - 6} L ${nowNode.x + 95} ${nowNode.y + 16} L ${tip1Node.x} ${tip1Node.y + 22} L ${tip1Node.x + 85} ${tip1Node.y - 25} L ${tip2Node.x - 50} ${tip2Node.y + 52} L ${tip2Node.x} ${tip2Node.y + 28} L ${tip3Node.x - 60} ${tip3Node.y + 58} L ${tip3Node.x} ${tip3Node.y + 34}`

  const filterCollapsePath = `M ${nowNode.x} ${nowNode.y} Q ${nowNode.x + 85} ${nowNode.y + 8}, ${tip1Node.x + 30} ${kToY(0.53)}`

  return (
    <div className='space-y-8'>
      <div className='flex flex-col justify-between gap-6 border-b border-border/70 pb-6 lg:flex-row lg:items-end'>
        <div>
          <p className='label-caps mb-2 text-flare'>
            Energy Projection · Timeline
          </p>
          <h2 className='display-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] text-foreground'>
            When Do We Reach Each Type?
          </h2>
          <p className='mt-2 max-w-[56ch] text-sm text-muted-foreground'>
            Estimated transition years calculated using Carl Sagan’s continuous Kardashev formula <span className='mono-note text-foreground/80'>K = (log₁₀P − 6) / 10</span> across global energy growth scenarios.
          </p>
        </div>

        <div className='flex flex-wrap gap-2' role='group' aria-label='Energy growth rate scenario'>
          {GROWTH_PRESETS.map(item => (
            <button
              key={item.id}
              type='button'
              onClick={() => onGrowthChange(item.id)}
              className={cn(
                'mono-note border px-3.5 py-2 text-[0.7rem] tracking-wider transition-colors duration-300',
                growthId === item.id
                  ? 'border-flare bg-flare/15 text-flare'
                  : 'border-border/80 bg-void/60 text-muted-foreground hover:border-flare/40 hover:text-foreground'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        {[
          { type: 'Type I', year: `~${yearI}`, sub: 'Planetary Civilization · 10¹⁶ W', id: 'tip-1' },
          { type: 'Type II', year: `~${yearII}`, sub: 'Stellar Civilization · 10²⁶ W', id: 'tip-2' },
          { type: 'Type III', year: `~${yearIII}+`, sub: 'Galactic Civilization · 10³⁶ W*', id: 'tip-3' }
        ].map(card => (
          <button
            key={card.id}
            type='button'
            onClick={() => setSelectedId(card.id)}
            className={cn(
              'group border p-5 text-left transition-all duration-300',
              selectedId === card.id
                ? 'border-flare/70 bg-flare/[0.06]'
                : 'border-border/60 bg-void/50 hover:border-flare/35'
            )}
          >
            <div className='flex items-baseline justify-between'>
              <span className='label-caps text-muted-foreground group-hover:text-flare/80'>
                {card.type}
              </span>
              <span className='mono-note text-[0.65rem] text-muted-foreground'>
                {(preset.rate * 100).toFixed(1)}% / yr
              </span>
            </div>
            <div className='display-serif mt-2 text-[clamp(2rem,3.4vw,2.8rem)] leading-none text-flare tabular-nums'>
              {card.year}
            </div>
            <p className='mono-note mt-2 text-[0.72rem] text-foreground/70'>
              {card.sub}
            </p>
          </button>
        ))}
      </div>

      <div className='relative overflow-hidden border border-border/70 bg-void/75 p-4 backdrop-blur-sm md:p-6'>
        <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-5 text-[0.72rem]'>
            <span className='mono-note flex items-center gap-2 text-foreground/85'>
              <span className='inline-block h-[2px] w-5 bg-foreground/80' />
              Historical (1900–2026)
            </span>
            <span className='mono-note flex items-center gap-2 text-flare'>
              <span className='inline-block h-[2px] w-5 bg-flare' />
              Optimistic (Socialism)
            </span>
            <span className='mono-note flex items-center gap-2 text-ember'>
              <span className='inline-block h-[2px] w-5 border-b border-dashed border-ember' />
              Pessimistic (Cosmic Barbarism)
            </span>
          </div>
          <span className='mono-note text-[0.65rem] text-muted-foreground'>
            Hover or click nodes to inspect
          </span>
        </div>

        <div className='w-full overflow-x-auto'>
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className='h-auto min-w-[640px] w-full select-none'
            role='img'
            aria-label='Kardashev Scale Timeline Projection Chart'
          >
            <defs>
              <linearGradient id='socialismGlow' x1='0%' y1='0%' x2='100%' y2='0%'>
                <stop offset='0%' stopColor='oklch(0.84 0.14 78)' stopOpacity='0.95' />
                <stop offset='100%' stopColor='oklch(0.92 0.12 82)' stopOpacity='1' />
              </linearGradient>
              <filter id='amberBlur' x='-20%' y='-20%' width='140%' height='140%'>
                <feGaussianBlur stdDeviation='3.5' result='blur' />
                <feMerge>
                  <feMergeNode in='blur' />
                  <feMergeNode in='SourceGraphic' />
                </feMerge>
              </filter>
            </defs>

            {[
              { k: 0.732, label: '0.73' },
              { k: 1.0, label: 'Type I (1.0)' },
              { k: 2.0, label: 'Type II (2.0)' },
              { k: 3.0, label: 'Type III (3.0)' }
            ].map(line => {
              const y = kToY(line.k)
              return (
                <g key={line.label}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={SVG_W - PAD_R}
                    y2={y}
                    stroke='rgba(255,255,255,0.09)'
                    strokeDasharray={line.k === 0.732 ? '2 4' : '4 6'}
                  />
                  <text
                    x={PAD_L - 10}
                    y={y + 4}
                    textAnchor='end'
                    className='fill-muted-foreground font-mono text-[10px]'
                  >
                    {line.label}
                  </text>
                </g>
              )
            })}

            <rect
              x={nowNode.x - 6}
              y={PAD_T}
              width={48}
              height={PLOT_H}
              fill='rgba(226, 168, 86, 0.05)'
            />
            <line
              x1={nowNode.x}
              y1={PAD_T}
              x2={nowNode.x}
              y2={PAD_T + PLOT_H}
              stroke='rgba(226, 168, 86, 0.35)'
              strokeDasharray='3 3'
            />
            <text
              x={nowNode.x + 6}
              y={PAD_T + 14}
              className='fill-flare/80 font-mono text-[9px] uppercase tracking-widest'
            >
              Great Filter / Rosa Luxemburg Threshold
            </text>

            <path
              d={filterCollapsePath}
              fill='none'
              stroke='rgba(190, 75, 55, 0.45)'
              strokeWidth='1.5'
              strokeDasharray='3 4'
            />
            <text
              x={tip1Node.x + 36}
              y={kToY(0.53) + 3}
              className='fill-ember/80 font-mono text-[9px]'
            >
              Ecological / Nuclear Collapse
            </text>

            <path
              d={barbarismPath}
              fill='none'
              stroke='oklch(0.62 0.16 32)'
              strokeWidth={activeScenario === 'barbarism' ? 2.6 : 1.5}
              strokeOpacity={activeScenario === 'barbarism' ? 0.95 : 0.45}
              strokeDasharray='6 4'
            />

            <path
              d={socialismPath}
              fill='none'
              stroke='url(#socialismGlow)'
              strokeWidth={activeScenario === 'socialism' ? 3 : 1.75}
              strokeOpacity={activeScenario === 'socialism' ? 1 : 0.45}
              filter={activeScenario === 'socialism' ? 'url(#amberBlur)' : undefined}
            />

            <path
              d={historyPath}
              fill='none'
              stroke='rgba(240, 232, 220, 0.85)'
              strokeWidth='2.2'
            />

            {nodes.map(node => {
              const isSelected = node.id === activeNode.id
              const isNow = node.kind === 'now'
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  onMouseEnter={() => setSelectedId(node.id)}
                  className='cursor-pointer'
                >
                  {isNow && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={13}
                      fill='rgba(226, 168, 86, 0.18)'
                      className='animate-pulse'
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isSelected ? 7 : isNow ? 6 : 4.5}
                    fill={
                      isNow || node.kind === 'milestone'
                        ? 'oklch(0.84 0.14 78)'
                        : 'oklch(0.92 0.014 80)'
                    }
                    stroke='oklch(0.1 0 0)'
                    strokeWidth='2'
                  />
                  <text
                    x={node.x}
                    y={SVG_H - 18}
                    textAnchor='middle'
                    className={cn(
                      'font-mono text-[10px]',
                      isSelected || isNow ? 'fill-flare' : 'fill-muted-foreground'
                    )}
                  >
                    {node.yearLabel}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <div className='mt-4 flex flex-col justify-between gap-4 border-t border-border/60 pt-4 md:flex-row md:items-center'>
          <div>
            <div className='flex items-center gap-3'>
              <span className='mono-note text-xs text-flare'>
                {activeNode.yearLabel}
              </span>
              <span className='text-foreground/30'>·</span>
              <span className='display-serif text-xl text-foreground'>
                {activeNode.title}
              </span>
              <span className='mono-note text-xs text-muted-foreground'>
                ({activeNode.power})
              </span>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              {activeNode.note}
            </p>
          </div>
          <div className='mono-note shrink-0 text-right text-[0.7rem] text-foreground/60'>
            K = {activeNode.k.toFixed(activeNode.kind === 'now' ? 3 : 2)}
          </div>
        </div>
      </div>

      <p className='mono-note text-[0.7rem] text-muted-foreground'>
        * Note: While pure exponential energy growth (~{(preset.rate * 100).toFixed(1)}%/yr) reaches Type III power around {yearIII}, physical interstellar expansion is bounded by the speed of light (c) and may take ~100,000+ years.
      </p>
    </div>
  )
}
