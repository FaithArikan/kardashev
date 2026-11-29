import type { FC, ReactNode } from 'react'
import type { EndingId } from '@/lib/game/types'

import { useId } from 'react'
import { cn } from '@/lib/utils'

const FLARE = 'oklch(0.84 0.14 78)'
const EMBER = 'oklch(0.62 0.16 32)'
const CHALK = 'oklch(0.92 0.01 80)'
const MUTED = 'rgba(255,255,255,0.22)'
const FAINT = 'rgba(255,255,255,0.08)'

// Deterministic star coordinates so SSR/hydration stays identical
const STARS: ReadonlyArray<readonly [number, number, number]> = [
    [42, 34, 0.9], [96, 62, 0.6], [148, 28, 0.8], [212, 46, 0.5],
    [438, 36, 0.7], [504, 58, 0.9], [568, 30, 0.6], [602, 74, 0.8],
    [68, 188, 0.7], [126, 206, 0.5], [184, 192, 0.8], [462, 202, 0.6],
    [536, 184, 0.9], [592, 210, 0.5], [34, 118, 0.6], [608, 134, 0.7]
]

export const EndingIllustration: FC<{
    endingId: EndingId
    compact?: boolean
    className?: string
}> = ({ endingId, compact = false, className }): ReactNode => {
    const uid = useId().replace(/:/g, '')

    return (
        <div
            aria-hidden='true'
            className={cn(
                'relative w-full overflow-hidden border bg-void',
                endingId === 'universal-commons'
                    ? 'border-flare/40'
                    : endingId === 'unfinished-dialectic'
                        ? 'border-border/70'
                        : 'border-ember/40',
                className
            )}
        >
            <svg
                viewBox='0 0 640 240'
                className='block aspect-[8/3] w-full'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
            >
                <defs>
                    <radialGradient id={`${uid}-glow-flare`} cx='50%' cy='50%' r='50%'>
                        <stop offset='0%' stopColor={FLARE} stopOpacity='0.34' />
                        <stop offset='55%' stopColor={FLARE} stopOpacity='0.08' />
                        <stop offset='100%' stopColor={FLARE} stopOpacity='0' />
                    </radialGradient>
                    <radialGradient id={`${uid}-glow-ember`} cx='50%' cy='50%' r='50%'>
                        <stop offset='0%' stopColor={EMBER} stopOpacity='0.36' />
                        <stop offset='55%' stopColor={EMBER} stopOpacity='0.09' />
                        <stop offset='100%' stopColor={EMBER} stopOpacity='0' />
                    </radialGradient>
                    <linearGradient id={`${uid}-split`} x1='0%' y1='0%' x2='100%' y2='0%'>
                        <stop offset='0%' stopColor={FLARE} stopOpacity='0.22' />
                        <stop offset='49%' stopColor={FLARE} stopOpacity='0.04' />
                        <stop offset='51%' stopColor={EMBER} stopOpacity='0.04' />
                        <stop offset='100%' stopColor={EMBER} stopOpacity='0.22' />
                    </linearGradient>
                </defs>

                {/* Subtle astronomical grid */}
                <line x1='0' y1='120' x2='640' y2='120' stroke={FAINT} strokeWidth='1' />
                <line x1='320' y1='0' x2='320' y2='240' stroke={FAINT} strokeWidth='1' />
                <rect x='12' y='12' width='616' height='216' stroke={FAINT} strokeWidth='1' />

                {/* Corner registration ticks */}
                <path d='M12 24V12H24M616 12H628V24M12 216V228H24M616 228H628V216' stroke={MUTED} strokeWidth='1' />

                {/* Starfield */}
                {STARS.map(([x, y, r], i) => (
                    <circle key={i} cx={x} cy={y} r={r} fill={CHALK} fillOpacity={0.35} />
                ))}

                {endingId === 'universal-commons' && (
                    <g>
                        <circle cx='320' cy='120' r='115' fill={`url(#${uid}-glow-flare)`} />

                        {/* Harmonic orbital commons rings */}
                        <circle cx='320' cy='120' r='88' stroke={FLARE} strokeOpacity='0.28' strokeWidth='1' strokeDasharray='4 6' />
                        <circle cx='320' cy='120' r='62' stroke={FLARE} strokeOpacity='0.55' strokeWidth='1.2' />
                        <ellipse cx='320' cy='120' rx='164' ry='42' stroke={FLARE} strokeOpacity='0.4' strokeWidth='1' />
                        <ellipse cx='320' cy='120' rx='164' ry='42' stroke={CHALK} strokeOpacity='0.18' strokeWidth='1' transform='rotate(-18 320 120)' />
                        <ellipse cx='320' cy='120' rx='164' ry='42' stroke={CHALK} strokeOpacity='0.18' strokeWidth='1' transform='rotate(18 320 120)' />

                        {/* 8-point symmetrical solidarity relay network */}
                        {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
                            const rad = (deg * Math.PI) / 180
                            const x1 = 320 + Math.cos(rad) * 32
                            const y1 = 120 + Math.sin(rad) * 32
                            const x2 = 320 + Math.cos(rad) * 88
                            const y2 = 120 + Math.sin(rad) * 88
                            return (
                                <g key={deg}>
                                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FLARE} strokeOpacity='0.45' strokeWidth='1' />
                                    <circle cx={x2} cy={y2} r='3.2' fill='#060608' stroke={FLARE} strokeWidth='1.4' />
                                </g>
                            )
                        })}

                        {/* Outer relay constellation nodes */}
                        <circle cx='156' cy='120' r='4' fill={FLARE} />
                        <circle cx='484' cy='120' r='4' fill={FLARE} />
                        <line x1='84' y1='120' x2='152' y2='120' stroke={FLARE} strokeOpacity='0.35' strokeWidth='1' />
                        <line x1='488' y1='120' x2='556' y2='120' stroke={FLARE} strokeOpacity='0.35' strokeWidth='1' />

                        {/* Penrose harmonic core */}
                        <circle cx='320' cy='120' r='26' fill='#060608' stroke={FLARE} strokeWidth='1.8' />
                        <circle cx='320' cy='120' r='17' stroke={CHALK} strokeOpacity='0.5' strokeWidth='0.9' />
                        <circle cx='320' cy='120' r='5' fill={FLARE} />
                    </g>
                )}

                {endingId === 'singularity-of-capital' && (
                    <g>
                        <circle cx='320' cy='120' r='118' fill={`url(#${uid}-glow-ember)`} />

                        {/* Extraction funnels converging into monopoly singularity */}
                        <polygon points='110,36 320,120 110,204' fill={EMBER} fillOpacity='0.06' stroke={EMBER} strokeOpacity='0.35' strokeWidth='1' />
                        <polygon points='530,36 320,120 530,204' fill={EMBER} fillOpacity='0.06' stroke={EMBER} strokeOpacity='0.35' strokeWidth='1' />

                        {/* Rigid concentric enclosure & toll-gate brackets */}
                        <polygon points='320,28 412,120 320,212 228,120' stroke={EMBER} strokeOpacity='0.45' strokeWidth='1.2' />
                        <polygon points='320,52 388,120 320,188 252,120' stroke={EMBER} strokeOpacity='0.7' strokeWidth='1.2' />
                        <rect x='272' y='72' width='96' height='96' stroke={CHALK} strokeOpacity='0.2' strokeWidth='1' strokeDasharray='3 4' />

                        {/* Inward siphon chevrons */}
                        <path d='M168 104L184 120L168 136M204 108L216 120L204 132' stroke={EMBER} strokeOpacity='0.75' strokeWidth='1.4' />
                        <path d='M472 104L456 120L472 136M436 108L424 120L436 132' stroke={EMBER} strokeOpacity='0.75' strokeWidth='1.4' />

                        {/* Consuming event horizon */}
                        <circle cx='320' cy='120' r='34' fill='#040406' stroke={EMBER} strokeWidth='2.2' />
                        <circle cx='320' cy='120' r='24' fill='#040406' stroke={EMBER} strokeOpacity='0.45' strokeWidth='1' strokeDasharray='2 3' />
                        <circle cx='320' cy='120' r='12' fill='#040406' stroke={CHALK} strokeOpacity='0.35' strokeWidth='0.8' />
                    </g>
                )}

                {endingId === 'unfinished-dialectic' && (
                    <g>
                        <rect x='12' y='12' width='616' height='216' fill={`url(#${uid}-split)`} />

                        {/* Left commons hemisphere (flare) */}
                        <path d='M320 38 A82 82 0 0 0 320 202' stroke={FLARE} strokeOpacity='0.75' strokeWidth='1.6' />
                        <path d='M320 62 A58 58 0 0 0 320 178' stroke={FLARE} strokeOpacity='0.45' strokeWidth='1' strokeDasharray='4 4' />
                        <circle cx='214' cy='120' r='22' fill='#060608' stroke={FLARE} strokeWidth='1.5' />
                        <circle cx='214' cy='120' r='6' fill={FLARE} />

                        {/* Right cartel hemisphere (ember) */}
                        <path d='M320 38 A82 82 0 0 1 320 202' stroke={EMBER} strokeOpacity='0.75' strokeWidth='1.6' />
                        <path d='M320 62 A58 58 0 0 1 320 178' stroke={EMBER} strokeOpacity='0.45' strokeWidth='1' strokeDasharray='4 4' />
                        <polygon points='426,98 448,120 426,142 404,120' fill='#060608' stroke={EMBER} strokeWidth='1.5' />
                        <circle cx='426' cy='120' r='5' fill={EMBER} />

                        {/* Connecting tension axis & interference wave */}
                        <line x1='236' y1='120' x2='404' y2='120' stroke={CHALK} strokeOpacity='0.4' strokeWidth='1' />
                        <path
                            d='M132 120 Q160 96 188 120 T244 120 T300 120 T356 120 T412 120 T468 120 T508 120'
                            stroke={CHALK}
                            strokeOpacity='0.28'
                            strokeWidth='1'
                        />

                        {/* Unresolved meridian fault line */}
                        <line x1='320' y1='20' x2='320' y2='220' stroke={CHALK} strokeOpacity='0.7' strokeWidth='1.2' strokeDasharray='6 5' />
                        <circle cx='320' cy='120' r='11' fill='#060608' stroke={CHALK} strokeWidth='1.4' />
                        <circle cx='320' cy='120' r='3' fill={CHALK} />
                    </g>
                )}

                {endingId === 'great-filter-collapse' && (
                    <g>
                        <circle cx='320' cy='112' r='96' fill={`url(#${uid}-glow-ember)`} opacity='0.7' />

                        {/* Broken planetary orbit fragments */}
                        <path d='M168 112 A152 38 0 0 1 286 75' stroke={EMBER} strokeOpacity='0.45' strokeWidth='1.1' />
                        <path d='M364 76 A152 38 0 0 1 472 112' stroke={MUTED} strokeWidth='1' strokeDasharray='5 5' />
                        <path d='M196 138 A152 38 0 0 0 444 138' stroke={EMBER} strokeOpacity='0.3' strokeWidth='1' strokeDasharray='3 6' />

                        {/* Fractured biosphere sphere */}
                        <circle cx='320' cy='112' r='44' fill='#060608' stroke={EMBER} strokeOpacity='0.8' strokeWidth='1.6' />
                        <path
                            d='M306 70 L318 94 L308 110 L328 126 L316 154'
                            stroke={EMBER}
                            strokeWidth='1.8'
                            strokeLinejoin='miter'
                        />
                        <path
                            d='M318 94 L344 102 L358 116'
                            stroke={EMBER}
                            strokeOpacity='0.65'
                            strokeWidth='1.2'
                        />

                        {/* Drifting debris shards */}
                        <polygon points='384,88 392,84 390,94' fill={EMBER} fillOpacity='0.7' />
                        <polygon points='248,134 256,128 258,138' fill={CHALK} fillOpacity='0.45' />
                        <polygon points='398,136 405,132 403,140' fill={EMBER} fillOpacity='0.5' />

                        {/* Flatlining biosphere stability telemetry */}
                        <path
                            d='M72 192 L176 192 L192 174 L206 206 L220 184 L234 198 L248 192 L568 192'
                            stroke={EMBER}
                            strokeOpacity='0.75'
                            strokeWidth='1.4'
                        />
                        <circle cx='568' cy='192' r='3' fill={EMBER} />
                    </g>
                )}

                {/* Minimalist technical plate captions (hidden in compact archive thumbnails) */}
                {!compact && (
                    <g fontFamily='var(--font-mono, monospace)' fontSize='9' letterSpacing='0.14em'>
                        <text x='24' y='216' fill={MUTED}>
                            {endingId === 'universal-commons'
                                ? 'PLATE I // SGR A* HARMONIC COMMONS'
                                : endingId === 'singularity-of-capital'
                                    ? 'PLATE II // EXTRACTION SINGULARITY'
                                    : endingId === 'unfinished-dialectic'
                                        ? 'PLATE III // UNRESOLVED MERIDIAN'
                                        : 'PLATE IV // BIOSPHERE FLATLINE'}
                        </text>
                        <text x='616' y='216' textAnchor='end' fill={endingId === 'universal-commons' ? FLARE : endingId === 'unfinished-dialectic' ? CHALK : EMBER} fillOpacity='0.8'>
                            {endingId === 'great-filter-collapse' ? 'STABILITY 0.0%' : 'KARDASHEV ≥ 3.00'}
                        </text>
                    </g>
                )}
            </svg>
        </div>
    )
}
