import type { FC, ReactNode } from 'react'
import type { Alignment, EndingArchive, EndingId, GameState, StageId } from '@/lib/game/types'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, VolumeX, RotateCcw, ChevronUp, ChevronDown, Award, X, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EndingIllustration } from '@/components/game/ending-illustration'
import { isAllowedHost } from '@/lib/game/host-guard'
import { UmbraLink } from '@/components/generals/umbra-link'
import { setBoost, setCameraOverride, subscribeFrame } from '@/lib/universe/store'
import {
    setGameBridgeActive,
    setGameBridgeState,
    setGameClickHandler,
    triggerGameClickPulse
} from '@/lib/universe/game-bridge'
import { CRISES, ENDINGS, STAGE_ORDER, STAGES, UPGRADES } from '@/lib/game/content'
import {
    ARCHIVE_STORAGE_KEY,
    ascendStage,
    buyUpgrade,
    canBuyUpgrade,
    canExpropriateUpgrade,
    canPrivatizeUpgrade,
    clickCelestial,
    createInitialState,
    deserializeArchive,
    deserializeState,
    dismissEnding,
    expropriateUpgrade,
    formatDuration,
    formatEta,
    formatPower,
    formatSurplus,
    getDerivedStats,
    getEffectiveRelationsDelta,
    getEffectiveSolidarityCost,
    getExpropriateCost,
    getPrivatizeRefund,
    getUpgradeCost,
    OVERDRIVE_COOLDOWN_SEC,
    OVERDRIVE_DURATION_SEC,
    privatizeUpgrade,
    recordEndingInArchive,
    resolveCrisis,
    serializeArchive,
    serializeState,
    setViewedStage,
    STORAGE_KEY,
    STRIKE_COOLDOWN_SEC,
    STRIKE_DURATION_SEC,
    tickGame,
    triggerGeneralStrike,
    triggerOverdrive
} from '@/lib/game/engine'
import { createGameAudio, type GameAudio } from '@/lib/game/audio'

const ENDING_ORDER: Array<EndingId> = [
    'universal-commons',
    'singularity-of-capital',
    'unfinished-dialectic',
    'great-filter-collapse'
]

const ENDING_HINTS: Record<EndingId, string> = {
    'universal-commons': 'Reach Type III (K ≥ 3.00) with Relations ≥ +25.',
    'singularity-of-capital': 'Reach Type III (K ≥ 3.00) with Relations ≤ −25.',
    'unfinished-dialectic': 'Reach Type III (K ≥ 3.00) with Relations between −24 and +24.',
    'great-filter-collapse': 'Allow Biosphere Stability to reach 0% before overcoming the Great Filter.'
}

interface ClickPulseText {
    id: number
    x: number
    y: number
    amount: string
    rentNote: string | null
}

type FilterTab = 'all' | 'socialism' | 'barbarism'

const POPUP_CLICK_GUARD_MS = 1200

export const GameScreen: FC = (): ReactNode => {
    const [state, setState] = useState<GameState>(() => createInitialState())
    const [filter, setFilter] = useState<FilterTab>('all')
    const [muted, setMuted] = useState(false)
    const [confirmReset, setConfirmReset] = useState(false)
    const [historyOpen, setHistoryOpen] = useState(false)
    const [archiveOpen, setArchiveOpen] = useState(false)
    const [archive, setArchive] = useState<EndingArchive>({})
    const [pulses, setPulses] = useState<Array<ClickPulseText>>([])
    const [purchasedFlash, setPurchasedFlash] = useState<Record<string, number>>({})
    const [newUpgradeIds, setNewUpgradeIds] = useState<Record<string, boolean>>({})
    const [unlockedPopupKey, setUnlockedPopupKey] = useState<string | null>(null)

    const stateRef = useRef<GameState>(state)
    const audioRef = useRef<GameAudio | null>(null)
    const pulseIdRef = useRef(0)
    const lastSyncMsRef = useRef(0)
    const lastSaveMsRef = useRef(0)
    const prevTimeRef = useRef(0)
    const prevCrisisRef = useRef<string | null>(null)
    const recordedEndingRef = useRef<EndingId | null>(null)
    const seenUpgradeIdsRef = useRef<Set<string> | null>(null)

    const commitState = useCallback((next: GameState, saveImmediately = false): void => {
        stateRef.current = next
        setState(next)

        if (saveImmediately && typeof window !== 'undefined') {
            try {
                window.localStorage.setItem(STORAGE_KEY, serializeState(next))
            }
            catch {
                // Ignore storage quota errors
            }
        }
    }, [])

    useEffect(() => {
        if (!isAllowedHost()) return

        const audio = createGameAudio()
        audioRef.current = audio

        let initialStage = stateRef.current.viewedStage

        try {
            const saved = deserializeState(window.localStorage.getItem(STORAGE_KEY))

            if (saved) {
                stateRef.current = saved
                setState(saved)
                initialStage = saved.viewedStage
                recordedEndingRef.current = saved.ending
            }

            setArchive(deserializeArchive(window.localStorage.getItem(ARCHIVE_STORAGE_KEY)))
        }
        catch {
            // Ignore storage access errors
        }

        setGameBridgeState({ active: true, viewedStage: initialStage })

        return () => {
            setGameBridgeActive(false)
            setGameClickHandler(null)
            setCameraOverride('play', null)
            audio.dispose()
            audioRef.current = null
        }
    }, [])

    // Sync camera distance per viewed celestial body
    useEffect(() => {
        const spec = STAGES[state.viewedStage]

        setCameraOverride('play', { distance: spec.cameraDistance })
    }, [state.viewedStage])

    useEffect(() => {
        if (state.activeCrisisId && state.activeCrisisId !== prevCrisisRef.current) {
            audioRef.current?.playCrisis()
        }

        prevCrisisRef.current = state.activeCrisisId
    }, [state.activeCrisisId])

    const handleCelestialClick = useCallback((clientX: number, clientY: number): void => {
        const result = clickCelestial(stateRef.current)

        commitState(result.state)
        triggerGameClickPulse()
        setBoost(0.75)
        window.setTimeout(() => setBoost(0), 160)

        audioRef.current?.playClick(result.state.viewedStage, result.state.relations)

        const id = ++pulseIdRef.current
        const jitterX = (Math.random() - 0.5) * 18
        const rentNote = result.siphonedByCapital >= 0.5
            ? `−${formatSurplus(result.siphonedByCapital)} rent`
            : null

        setPulses(prev => [
            ...prev.slice(-11),
            {
                id,
                x: clientX + jitterX,
                y: clientY,
                amount: `+${formatSurplus(result.gainedSurplus)}`,
                rentNote
            }
        ])

        window.setTimeout(() => {
            setPulses(prev => prev.filter(p => p.id !== id))
        }, 860)
    }, [commitState])

    // Register 3D raycast click handler
    useEffect(() => {
        setGameClickHandler(handleCelestialClick)

        return () => setGameClickHandler(null)
    }, [handleCelestialClick])

    // Single GSAP ticker loop (via subscribeFrame)
    useEffect(() => {
        return subscribeFrame(frame => {
            const t = frame.time
            const dt = prevTimeRef.current > 0 ? Math.min(0.25, Math.max(0, t - prevTimeRef.current)) : 0.016

            prevTimeRef.current = t

            const next = tickGame(stateRef.current, dt)

            stateRef.current = next
            const derived = getDerivedStats(next)

            setGameBridgeState({
                active: true,
                viewedStage: next.viewedStage,
                relations: next.relations,
                stability: next.stability,
                structureCounts: derived.structureCountsByStage,
                upgradeCounts: next.owned
            })

            const now = performance.now()

            if (now - lastSyncMsRef.current >= 100) {
                lastSyncMsRef.current = now
                setState(next)
            }

            if (now - lastSaveMsRef.current >= 10000) {
                lastSaveMsRef.current = now
                try {
                    window.localStorage.setItem(STORAGE_KEY, serializeState(next))
                }
                catch {
                    // Ignore
                }
            }
        })
    }, [])

    const stats = useMemo(() => getDerivedStats(state), [state])
    const activeStageDef = STAGES[state.activeStage]
    const viewedStageDef = STAGES[state.viewedStage]

    const stageUpgrades = useMemo(() => {
        return UPGRADES.filter(u => {
            if (u.stage !== state.viewedStage) return false
            if (u.minK !== undefined && stats.kardashev < u.minK && (state.owned[u.id] ?? 0) <= 0) return false
            if (filter === 'all') return true

            return u.alignment === filter
        })
    }, [state.viewedStage, state.owned, stats.kardashev, filter])

    const nextEraK = useMemo(() => {
        const lockedThresholds = UPGRADES
            .filter(u => u.stage === state.viewedStage && u.minK !== undefined && stats.kardashev < u.minK && (state.owned[u.id] ?? 0) <= 0)
            .map(u => u.minK as number)

        return lockedThresholds.length > 0 ? Math.min(...lockedThresholds) : null
    }, [state.viewedStage, state.owned, stats.kardashev])

    const activeCrisis = useMemo(
        () => (state.activeCrisisId ? CRISES.find(c => c.id === state.activeCrisisId) ?? null : null),
        [state.activeCrisisId]
    )

    const endingDef = state.ending && !state.endingDismissed ? ENDINGS[state.ending] : null
    const activePopupKey = endingDef
        ? `ending:${endingDef.id}`
        : activeCrisis
            ? `crisis:${activeCrisis.id}`
            : null
    const popupReady = activePopupKey !== null && unlockedPopupKey === activePopupKey

    useEffect(() => {
        if (!activePopupKey) {
            setUnlockedPopupKey(null)
            return
        }

        const timer = window.setTimeout(() => {
            setUnlockedPopupKey(activePopupKey)
        }, POPUP_CLICK_GUARD_MS)

        return () => window.clearTimeout(timer)
    }, [activePopupKey])

    // Live browser tab title: always shows Socialism or Barbarism + live K & (!) alert
    useEffect(() => {
        if (typeof document === 'undefined') return

        const alertPrefix = activeCrisis !== null || stats.canAscend ? '(!) ' : ''
        document.title = `${alertPrefix}K ${stats.kardashev.toFixed(3)} · Socialism or Barbarism`
    }, [stats.kardashev, stats.canAscend, activeCrisis])

    useEffect(() => {
        return () => {
            if (typeof document !== 'undefined') {
                document.title = 'Socialism or Barbarism'
            }
        }
    }, [])

    // Record newly reached endings into persistent archive
    useEffect(() => {
        if (!state.ending) {
            recordedEndingRef.current = null

            return
        }

        if (recordedEndingRef.current === state.ending) return

        recordedEndingRef.current = state.ending
        setArchive(prev => {
            const next = recordEndingInArchive(prev, state.ending as EndingId, state.elapsedSec, stats.kardashev)

            try {
                window.localStorage.setItem(ARCHIVE_STORAGE_KEY, serializeArchive(next))
            }
            catch {
                // Ignore storage quota errors
            }

            return next
        })
    }, [state.ending, state.elapsedSec, stats.kardashev])

    // Detect newly unlocked era upgrades and briefly mark them as NEW
    useEffect(() => {
        const unlockedIds = UPGRADES
            .filter(u =>
                state.unlockedStages.includes(u.stage) &&
                (u.minK === undefined || stats.kardashev >= u.minK || (state.owned[u.id] ?? 0) > 0)
            )
            .map(u => u.id)

        if (seenUpgradeIdsRef.current === null) {
            seenUpgradeIdsRef.current = new Set(unlockedIds)

            return
        }

        const freshIds = unlockedIds.filter(id => !seenUpgradeIdsRef.current?.has(id))

        if (freshIds.length === 0) return

        for (const id of freshIds) {
            seenUpgradeIdsRef.current.add(id)
        }

        setNewUpgradeIds(prev => {
            const next = { ...prev }

            for (const id of freshIds) next[id] = true

            return next
        })

        const timer = window.setTimeout(() => {
            setNewUpgradeIds(prev => {
                const next = { ...prev }

                for (const id of freshIds) delete next[id]

                return next
            })
        }, 12000)

        return () => window.clearTimeout(timer)
    }, [state.unlockedStages, state.owned, stats.kardashev])

    const onBuy = (id: string, alignment: Alignment): void => {
        const next = buyUpgrade(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playPurchase(alignment)

        const stamp = Date.now()
        setPurchasedFlash(prev => ({ ...prev, [id]: stamp }))
        setNewUpgradeIds(prev => {
            if (!prev[id]) return prev
            const copy = { ...prev }
            delete copy[id]

            return copy
        })
        window.setTimeout(() => {
            setPurchasedFlash(prev => {
                if (prev[id] !== stamp) return prev
                const copy = { ...prev }
                delete copy[id]

                return copy
            })
        }, 560)
    }

    const onExpropriate = (id: string): void => {
        const next = expropriateUpgrade(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playPurchase('socialism')
    }

    const onPrivatize = (id: string): void => {
        const next = privatizeUpgrade(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playPurchase('barbarism')
    }

    const onAscend = (): void => {
        const next = ascendStage(stateRef.current)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playAscend()
    }

    const onStrike = (): void => {
        const next = triggerGeneralStrike(stateRef.current)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playStrike()
    }

    const onOverdrive = (): void => {
        const next = triggerOverdrive(stateRef.current)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playOverdrive()
    }

    const onSelectStage = (id: StageId): void => {
        const next = setViewedStage(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next)
    }

    const onResolveCrisis = (choiceIndex: number): void => {
        if (!popupReady) return

        const next = resolveCrisis(stateRef.current, choiceIndex)

        commitState(next, true)
    }

    const onReset = (): void => {
        if (!confirmReset) {
            setConfirmReset(true)
            window.setTimeout(() => setConfirmReset(false), 3500)

            return
        }

        const fresh = createInitialState()

        setConfirmReset(false)
        commitState(fresh, true)
    }

    const toggleMute = (): void => {
        const next = !muted

        setMuted(next)
        audioRef.current?.setMuted(next)
    }

    const fullK = stats.kardashev.toFixed(6)
    const relationsPercent = ((state.relations + 100) / 200) * 100
    const isSocialist = state.relations >= 15
    const isBarbaric = state.relations <= -15

    return (
        <main id='main' className='relative h-[100svh] w-full overflow-hidden text-foreground'>
            {/* Floating click telemetry */}
            <div className='pointer-events-none fixed inset-0 z-30 overflow-hidden'>
                {pulses.map(p => (
                    <div
                        key={p.id}
                        style={{ left: p.x, top: p.y }}
                        className='umbra-float-up absolute text-center'
                    >
                        <div className='mono-note text-xs font-medium text-flare drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]'>
                            {p.amount}
                        </div>
                        {p.rentNote && (
                            <div className='mono-note text-[0.6rem] text-ember'>
                                {p.rentNote}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className='relative z-10 flex h-full w-full flex-col md:flex-row'>
                <section className='relative flex h-[56svh] w-full flex-col justify-between px-3.5 pb-2 pt-12 md:h-full md:w-[62%] md:px-10 md:pb-7 md:pt-20'>
                    <a
                        data-game-ui='true'
                        href='https://ozymandias.games'
                        target='_blank'
                        rel='noopener noreferrer'
                        className={cn(
                            'mono-note group absolute right-3.5 z-20 inline-flex items-center gap-1.5 border border-flare/40 bg-void/70 px-2.5 py-1 text-[0.58rem] tracking-wider text-foreground/85 backdrop-blur-sm transition-all duration-200 hover:border-flare hover:bg-flare/15 hover:text-flare md:right-6 md:top-7 md:px-3 md:py-1.5 md:text-[0.62rem]',
                            process.env.NEXT_PUBLIC_ITCH_BUILD === '1' ? 'top-2.5' : 'top-[4.5rem]'
                        )}
                    >
                        <span>See more at Ozymandias Games</span>
                        <ArrowUpRight className='size-3 shrink-0 text-flare transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
                    </a>

                    <div className='pointer-events-none flex flex-col gap-1.5 md:gap-3'>
                        {/* Celestial Stage Ribbon */}
                        <div
                            data-game-ui='true'
                            className='pointer-events-auto flex flex-nowrap items-center gap-1 overflow-x-auto sm:gap-2 md:flex-wrap md:overflow-visible'
                        >
                            {STAGE_ORDER.map(id => {
                                const def = STAGES[id]
                                const unlocked = state.unlockedStages.includes(id)
                                const viewed = state.viewedStage === id
                                const isActive = state.activeStage === id
                                const isNextReady = Boolean(stats.canAscend && stats.nextStage?.id === id)

                                return (
                                    <button
                                        key={id}
                                        type='button'
                                        disabled={!unlocked && !isNextReady}
                                        onClick={() => (isNextReady ? onAscend() : onSelectStage(id))}
                                        title={isNextReady ? `${activeStageDef.nextProjectName} · ${formatSurplus(activeStageDef.ascensionCost)} ES` : undefined}
                                        className={cn(
                                            'mono-note shrink-0 border px-2 py-0.5 text-[0.58rem] tracking-wider transition-all md:px-2.5 md:py-1 md:text-[0.62rem]',
                                            isNextReady
                                                ? 'animate-pulse border-flare bg-flare/15 text-flare hover:bg-flare/25'
                                                : viewed
                                                    ? 'border-flare bg-flare/15 text-flare'
                                                    : unlocked
                                                        ? 'border-border/70 bg-void/65 text-foreground/80 hover:border-flare/50'
                                                        : 'cursor-not-allowed border-border/30 bg-void/30 text-muted-foreground/40'
                                        )}
                                    >
                                        {def.roman}. {def.name}
                                        {isActive ? ' ·' : isNextReady ? ' ↑' : ''}
                                    </button>
                                )
                            })}
                        </div>

                        {/* Giant K Readout */}
                        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-0.5 md:gap-x-6 md:gap-y-1'>
                            <div>
                                <p className='label-caps text-[0.5rem] text-muted-foreground md:text-[0.58rem]'>
                                    Kardashev Index · {viewedStageDef.name}
                                </p>
                                <h1 className='display-serif tabular-nums text-[1.75rem] leading-none text-foreground md:text-[clamp(2.4rem,6vw,5.4rem)] md:leading-[0.95]'>
                                    K {fullK}
                                </h1>
                            </div>

                            <div className='flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[0.68rem] md:gap-x-5 md:gap-y-1 md:text-xs'>
                                <div>
                                    <InfoTip
                                        label='Output'
                                        tip='Civilization power (Watts). Raises your Kardashev Index (K) and unlocks eras & stages.'
                                        align='left'
                                        className='label-caps block text-[0.55rem] text-muted-foreground'
                                    />
                                    <span className='mono-note text-foreground/90'>
                                        {formatPower(state.powerWatts)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-flare/80'>
                                        +{formatPower(stats.powerPerSec)}/s
                                    </span>
                                </div>
                                <div>
                                    <InfoTip
                                        label='Surplus'
                                        tip='Energy Surplus (ES). Currency spent to build structures and launch the next celestial stage.'
                                        className='label-caps block text-[0.55rem] text-muted-foreground'
                                    />
                                    <span className='mono-note text-flare'>
                                        {formatSurplus(state.energySurplus)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-muted-foreground'>
                                        +{formatSurplus(stats.surplusPerSec)}/s
                                    </span>
                                </div>
                                <div>
                                    <InfoTip
                                        label='Solidarity'
                                        tip='Collective organization. Multiplies Power, ES/s, and Clicks while Relations ≥ 0, is spent to build advanced Commons, and counters Capital Veto & Galactic Lag. Drifts down over time and under Capital dominance; call General Strike to surge.'
                                        className='label-caps block text-[0.55rem] text-muted-foreground'
                                    />
                                    <span className='mono-note text-foreground/90'>
                                        {Math.floor(state.solidarity)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-muted-foreground'>
                                        ×{stats.solidarityMultiplier.toFixed(2)}
                                    </span>
                                    {Math.abs(stats.solidarityPerSec) >= 0.05 && (
                                        <span
                                            className={cn(
                                                'mono-note ml-1.5 text-[0.58rem]',
                                                stats.solidarityPerSec > 0 ? 'text-flare/80' : 'text-ember/90'
                                            )}
                                        >
                                            {stats.solidarityPerSec > 0 ? '+' : '−'}
                                            {Math.abs(stats.solidarityPerSec).toFixed(1)}/s
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* First-click & first-build onboarding hints */}
                    {state.clickCount === 0 && !activeCrisis && !endingDef && (
                        <div className='pointer-events-none my-auto flex justify-center'>
                            <span className='mono-note animate-pulse border border-flare/40 bg-void/70 px-3.5 py-1.5 text-[0.66rem] tracking-wider text-flare backdrop-blur-sm'>
                                Click {viewedStageDef.name} · {viewedStageDef.clickVerb}
                            </span>
                        </div>
                    )}
                    {state.clickCount > 0 && Object.keys(state.owned).length === 0 && state.energySurplus >= 15 && !activeCrisis && !endingDef && (
                        <div className='pointer-events-none my-auto flex justify-center'>
                            <span className='mono-note border border-flare/40 bg-void/70 px-3.5 py-1.5 text-[0.64rem] tracking-wider text-flare backdrop-blur-sm'>
                                Spend Surplus (ES) to build your first system →
                            </span>
                        </div>
                    )}

                    {/* Bottom-Left Gauges & Historical Dispatch */}
                    <div className='pointer-events-none space-y-1.5 md:space-y-2.5'>
                        <div className='grid max-w-xl grid-cols-2 gap-1.5 sm:gap-3'>
                            {/* Relations of Production Gauge */}
                            <div className='border border-border/60 bg-void/50 px-2.5 py-1.5 backdrop-blur-sm md:bg-void/65 md:px-3.5 md:py-2.5'>
                                <div className='flex items-baseline justify-between gap-1.5 md:gap-2'>
                                    <InfoTip
                                        label='Relations'
                                        tip='Production relations (−100 Barbarism ↔ +100 Socialism). Shapes drag, multipliers, and your Type III ending.'
                                        align='left'
                                        position='top'
                                        className='label-caps text-[0.5rem] text-muted-foreground md:text-[0.56rem]'
                                    />
                                    <span
                                        className={cn(
                                            'mono-note truncate text-[0.58rem] md:text-[0.65rem]',
                                            isSocialist ? 'text-flare' : isBarbaric ? 'text-ember' : 'text-foreground/80'
                                        )}
                                    >
                                        {stats.ideologyLabel} ({state.relations > 0 ? `+${Math.round(state.relations)}` : Math.round(state.relations)})
                                    </span>
                                </div>
                                <div className='relative mt-1.5 h-1 w-full bg-foreground/10 md:mt-2'>
                                    <div className='absolute left-1/2 top-0 h-full w-px bg-foreground/30' />
                                    <div
                                        style={{ left: `${relationsPercent}%` }}
                                        className={cn(
                                            'absolute top-1/2 h-2.5 w-1.5 -translate-x-1/2 -translate-y-1/2 transition-all duration-300',
                                            isSocialist ? 'bg-flare' : isBarbaric ? 'bg-ember' : 'bg-foreground'
                                        )}
                                    />
                                </div>
                                <div className='mt-1 hidden justify-between font-mono text-[0.55rem] text-muted-foreground sm:flex'>
                                    <span>Barbarism</span>
                                    {stats.classFrictionRate > 0 && (
                                        <InfoTip
                                            label={`Class Friction: −${Math.round(stats.classFrictionRate * 100)}% ES/s`}
                                            tip='Mixing Commons and Capital structures (2+ each) creates institutional drag and biosphere drain. Commit to one path or call a General Strike.'
                                            position='top'
                                            className='text-ember/90'
                                        />
                                    )}
                                    <span>Socialism</span>
                                </div>
                            </div>

                            {/* Biosphere / Late-Game Cosmic Tension Gauge */}
                            {(() => {
                                const isLateStage = state.activeStage === 'sun' || state.activeStage === 'blackhole'
                                const isLateSocialism = isLateStage && state.relations >= 15
                                const isLateBarbarism = isLateStage && state.relations < -15
                                const coordPct = isLateSocialism && stats.coordinationTargetSolidarity > 0
                                    ? Math.min(100, Math.round((state.solidarity / stats.coordinationTargetSolidarity) * 100))
                                    : 100
                                const overstretchPct = Math.round(stats.imperialOverstretchRate * 100)

                                return (
                                    <div className='border border-border/60 bg-void/50 px-2.5 py-1.5 backdrop-blur-sm md:bg-void/65 md:px-3.5 md:py-2.5'>
                                        <div className='flex items-baseline justify-between gap-1.5 md:gap-2'>
                                            {isLateSocialism ? (
                                                <InfoTip
                                                    label='Galactic Coordination'
                                                    tip={`Across light-years, coordinating stellar commons scales with your structures (currently requires ${stats.coordinationTargetSolidarity} Solidarity). Below target, Relativistic Lag slows ES/s (up to −35%) and Power/s (halted by General Strike).`}
                                                    align='left'
                                                    position='top'
                                                    className='label-caps text-[0.5rem] text-muted-foreground md:text-[0.56rem]'
                                                />
                                            ) : isLateBarbarism ? (
                                                <InfoTip
                                                    label='Imperial Overstretch'
                                                    tip='Ruling stellar monopolies causes up to 22% ES/s bureaucratic & rebellion drag. Suppress it with Market Overdrive or halt it with General Strike.'
                                                    align='left'
                                                    position='top'
                                                    className='label-caps text-[0.5rem] text-muted-foreground md:text-[0.56rem]'
                                                />
                                            ) : (
                                                <InfoTip
                                                    label={state.filterCleared ? 'Great Filter Overcome' : 'Biosphere Stability'}
                                                    tip='Planetary survival during the Great Filter (Earth → Mars). Reaching 0% ends the run in collapse. Permanently secured at the Sun or via Martian Councils (R ≥ +20).'
                                                    align='left'
                                                    position='top'
                                                    className='label-caps text-[0.5rem] text-muted-foreground md:text-[0.56rem]'
                                                />
                                            )}

                                            <div className='flex items-baseline gap-1.5'>
                                                <span
                                                    className={cn(
                                                        'mono-note text-[0.58rem] md:text-[0.65rem]',
                                                        isLateSocialism
                                                            ? stats.coordinationLagRate > 0 ? 'text-ember' : 'text-flare'
                                                            : isLateBarbarism
                                                                ? overstretchPct > 0 ? 'text-ember' : 'text-flare'
                                                                : state.filterCleared
                                                                    ? 'text-flare'
                                                                    : state.stability < 30
                                                                        ? 'text-ember animate-pulse'
                                                                        : 'text-foreground/85'
                                                    )}
                                                >
                                                    {isLateSocialism
                                                        ? stats.coordinationLagRate > 0 ? `${coordPct}% Sync` : 'Synced'
                                                        : isLateBarbarism
                                                            ? overstretchPct > 0 ? `−${overstretchPct}% ES/s` : 'Suppressed'
                                                            : state.filterCleared
                                                                ? 'Secured'
                                                                : `${state.stability.toFixed(1)}%`}
                                                </span>
                                                {!isLateStage && !state.filterCleared && Math.abs(stats.stabilityPerSec) >= 0.0005 && (
                                                    <span
                                                        className={cn(
                                                            'mono-note text-[0.58rem]',
                                                            stats.stabilityPerSec > 0 ? 'text-flare/85' : 'text-ember'
                                                        )}
                                                    >
                                                        {stats.stabilityPerSec > 0 ? '+' : '−'}
                                                        {Math.abs(stats.stabilityPerSec).toFixed(2)}%/s
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className='mt-1.5 h-1 w-full bg-foreground/10 md:mt-2'>
                                            <div
                                                style={{
                                                    width: `${isLateSocialism
                                                        ? coordPct
                                                        : isLateBarbarism
                                                            ? Math.max(8, 100 - overstretchPct * 4)
                                                            : state.filterCleared
                                                                ? 100
                                                                : state.stability}%`
                                                }}
                                                className={cn(
                                                    'h-full transition-all duration-300',
                                                    isLateSocialism
                                                        ? stats.coordinationLagRate > 0 ? 'bg-ember' : 'bg-flare'
                                                        : isLateBarbarism
                                                            ? overstretchPct > 0 ? 'bg-ember' : 'bg-flare'
                                                            : state.filterCleared
                                                                ? 'bg-flare'
                                                                : state.stability < 30
                                                                    ? 'bg-ember'
                                                                    : 'bg-foreground/75'
                                                )}
                                            />
                                        </div>
                                        <div className='mt-1 hidden justify-between gap-2 font-mono text-[0.55rem] text-muted-foreground sm:flex'>
                                            <span className='min-w-0'>
                                                {stats.collapseEtaSec !== null ? (
                                                    <InfoTip
                                                        label={`Collapse in ${formatEta(stats.collapseEtaSec)}`}
                                                        tip='Biosphere is draining. Build stabilizing structures, call a General Strike, or reach the Sun before 0%.'
                                                        align='left'
                                                        position='top'
                                                        className='text-ember'
                                                    />
                                                ) : stats.coordinationLagRate > 0 ? (
                                                    <InfoTip
                                                        label={`Coord. Lag: −${Math.round(stats.coordinationLagRate * 100)}% ES/s`}
                                                        tip={`Reach ${stats.coordinationTargetSolidarity} Solidarity (now ${Math.floor(state.solidarity)}) or call a General Strike to eliminate relativistic lag.`}
                                                        align='left'
                                                        position='top'
                                                        className='text-ember'
                                                    />
                                                ) : stats.imperialOverstretchRate > 0 ? (
                                                    <InfoTip
                                                        label={`Overstretch: −${overstretchPct}% ES/s`}
                                                        tip='Late-stage monopoly friction slows passive ES/s. Trigger Market Overdrive or General Strike to suppress it.'
                                                        align='left'
                                                        position='top'
                                                        className='text-ember'
                                                    />
                                                ) : stats.capitalRentRate > 0 ? (
                                                    <InfoTip
                                                        label={`Capital Rent: −${Math.round(stats.capitalRentRate * 100)}% clicks`}
                                                        tip='Below −15 Relations, capital siphons up to 38% of manual clicks. Call a General Strike to halt extraction.'
                                                        align='left'
                                                        position='top'
                                                    />
                                                ) : stats.capitalFlightRate > 0 ? (
                                                    <InfoTip
                                                        label={`Capital Flight: −${Math.round(stats.capitalFlightRate * 100)}% ES/s`}
                                                        tip='During Socialist Transition (+15 to +74 Relations), capital resists and slows passive ES/s (up to −30%). Reach +75 Relations, clear the Filter, or call a General Strike.'
                                                        align='left'
                                                        position='top'
                                                    />
                                                ) : isLateSocialism ? (
                                                    <InfoTip
                                                        label='Relativistic Sync Active'
                                                        tip={`Solidarity meets the ${stats.coordinationTargetSolidarity} sync threshold; no coordination drag.`}
                                                        align='left'
                                                        position='top'
                                                        className='text-flare/85'
                                                    />
                                                ) : (
                                                    <InfoTip
                                                        label='No Capital Drag'
                                                        tip='No active Rent, Capital Flight, or Overstretch penalty.'
                                                        align='left'
                                                        position='top'
                                                    />
                                                )}
                                            </span>
                                            <span className='shrink-0'>{formatDuration(state.elapsedSec)}</span>
                                        </div>
                                    </div>
                                )
                            })()}
                        </div>

                        {/* Historical Dispatch Ticker */}
                        <div
                            data-game-ui='true'
                            className='pointer-events-auto max-w-xl border border-border/60 bg-void/55 backdrop-blur-sm md:bg-void/70'
                        >
                            {historyOpen && (
                                <div className='max-h-36 space-y-1.5 overflow-y-auto border-b border-border/50 px-3.5 py-2.5'>
                                    {state.dispatches.slice(1, 30).map(d => (
                                        <p
                                            key={d.id}
                                            className={cn(
                                                'mono-note text-[0.64rem]',
                                                d.tone === 'socialism'
                                                    ? 'text-flare/85'
                                                    : d.tone === 'barbarism' || d.tone === 'warning'
                                                        ? 'text-ember/90'
                                                        : 'text-muted-foreground'
                                            )}
                                        >
                                            {d.text}
                                        </p>
                                    ))}
                                </div>
                            )}
                            <button
                                type='button'
                                onClick={() => setHistoryOpen(v => !v)}
                                className='flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left md:gap-3 md:px-3.5 md:py-2'
                            >
                                <span
                                    className={cn(
                                        'mono-note truncate text-[0.6rem] md:text-[0.68rem]',
                                        state.dispatches[0]?.tone === 'socialism'
                                            ? 'text-flare'
                                            : state.dispatches[0]?.tone === 'barbarism' || state.dispatches[0]?.tone === 'warning'
                                                ? 'text-ember'
                                                : 'text-foreground/85'
                                    )}
                                >
                                    {state.dispatches[0]?.text}
                                </span>
                                {historyOpen ? (
                                    <ChevronDown className='size-3.5 shrink-0 text-muted-foreground' />
                                ) : (
                                    <ChevronUp className='size-3.5 shrink-0 text-muted-foreground' />
                                )}
                            </button>
                        </div>
                    </div>
                </section>

                <aside
                    data-game-ui='true'
                    className='flex h-[44svh] w-full flex-col border-t border-border/70 bg-void/80 backdrop-blur-md md:h-full md:w-[38%] md:border-l md:border-t-0 md:pt-16'
                >
                    {/* Active Stage Header & Ascension Project */}
                    <div className='border-b border-border/60 px-4 py-2.5 md:px-5 md:py-4'>
                        <div className='flex items-baseline justify-between gap-2'>
                            <h2 className='display-serif text-lg text-foreground md:text-2xl'>
                                {activeStageDef.roman}. {activeStageDef.name}
                            </h2>
                            <span className='mono-note text-[0.62rem] text-muted-foreground md:text-[0.65rem]'>
                                Target K {activeStageDef.targetK.toFixed(2)}
                            </span>
                        </div>
                        <p className='mt-1 hidden text-xs leading-relaxed text-muted-foreground md:block'>
                            {activeStageDef.epigraph}
                        </p>

                        {/* Stage Progress Bar */}
                        <div className='mt-2 h-1 w-full bg-foreground/10 md:mt-3'>
                            <div
                                style={{ width: `${stats.stageProgress * 100}%` }}
                                className='h-full bg-flare transition-all duration-300'
                            />
                        </div>

                        {/* Ascension / Next Celestial Body Button */}
                        {stats.nextStage && (
                            <button
                                type='button'
                                disabled={!stats.canAscend}
                                onClick={onAscend}
                                className={cn(
                                    'mt-2 flex w-full items-center justify-between border px-3 py-1.5 text-left transition-all duration-300 md:mt-3 md:px-3.5 md:py-2.5',
                                    stats.canAscend
                                        ? 'animate-pulse border-flare bg-flare/15 text-flare hover:bg-flare/25'
                                        : 'cursor-not-allowed border-border/60 bg-void/50 text-muted-foreground'
                                )}
                            >
                                <div>
                                    <span className='label-caps block text-[0.54rem] md:text-[0.58rem]'>
                                        {stats.canAscend ? 'Ready for Transition' : `Next Body · ${stats.nextStage.name}`}
                                    </span>
                                    <span className='mono-note text-[0.7rem] md:text-xs'>
                                        {activeStageDef.nextProjectName}
                                    </span>
                                </div>
                                <div className='text-right font-mono text-[0.6rem] md:text-[0.65rem]'>
                                    <div>K ≥ {activeStageDef.targetK.toFixed(2)}</div>
                                    <div>{formatSurplus(activeStageDef.ascensionCost)} ES</div>
                                </div>
                            </button>
                        )}

                        {/* Dialectical Tactical Actions: General Strike vs. Deregulation Overdrive */}
                        <div className='mt-2 grid grid-cols-2 gap-1.5 md:mt-3 md:gap-2'>
                            <div>
                                <button
                                    type='button'
                                    disabled={state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0 || state.overdriveRemainingSec > 0}
                                    onClick={onStrike}
                                    title='Instant +4 Relations & Solidarity surge (scales by stage). For 12s: boosts Sol/s & Stability, waives Capital Veto on Commons, and halts Solidarity drift, Rent, Flight, Friction & Coord. Lag.'
                                    className={cn(
                                        'mono-note w-full border px-2 py-1 text-left text-[0.6rem] leading-snug transition-colors md:px-2.5 md:py-1.5 md:text-[0.62rem]',
                                        state.strikeRemainingSec > 0
                                            ? 'border-flare bg-flare/20 text-flare'
                                            : state.strikeCooldownSec > 0 || state.overdriveRemainingSec > 0
                                                ? 'cursor-not-allowed border-border/50 text-muted-foreground'
                                                : 'border-border/80 text-foreground/85 hover:border-flare/60 hover:text-flare'
                                    )}
                                >
                                    <span className='block font-medium'>
                                        {state.strikeRemainingSec > 0
                                            ? `Strike Active (${Math.ceil(state.strikeRemainingSec)}s)`
                                            : state.strikeCooldownSec > 0
                                                ? `General Strike (${Math.ceil(state.strikeCooldownSec)}s)`
                                                : 'General Strike'}
                                    </span>
                                    <span className='hidden text-[0.55rem] text-muted-foreground sm:block'>
                                        {STRIKE_DURATION_SEC}s · +Sol, +Stab · Halts Rent/Flight/Friction
                                    </span>
                                </button>
                                {(state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0) && (
                                    <div className='mt-1 h-0.5 w-full bg-foreground/10'>
                                        <div
                                            style={{
                                                width: state.strikeRemainingSec > 0
                                                    ? `${(state.strikeRemainingSec / STRIKE_DURATION_SEC) * 100}%`
                                                    : `${((STRIKE_COOLDOWN_SEC - state.strikeCooldownSec) / STRIKE_COOLDOWN_SEC) * 100}%`
                                            }}
                                            className={cn(
                                                'h-full transition-all duration-150',
                                                state.strikeRemainingSec > 0 ? 'bg-flare' : 'bg-foreground/30'
                                            )}
                                        />
                                    </div>
                                )}
                            </div>

                            <div>
                                <button
                                    type='button'
                                    disabled={state.overdriveRemainingSec > 0 || state.overdriveCooldownSec > 0 || state.strikeRemainingSec > 0}
                                    onClick={onOverdrive}
                                    title='Instant −4 Relations & −4 Solidarity. For 12s: +65% ES/s, +45% W/s, +35% Clicks, −0.22%/s Stability, −0.35 Sol/s.'
                                    className={cn(
                                        'mono-note w-full border px-2 py-1 text-left text-[0.6rem] leading-snug transition-colors md:px-2.5 md:py-1.5 md:text-[0.62rem]',
                                        state.overdriveRemainingSec > 0
                                            ? 'border-ember bg-ember/20 text-ember'
                                            : state.overdriveCooldownSec > 0 || state.strikeRemainingSec > 0
                                                ? 'cursor-not-allowed border-border/50 text-muted-foreground'
                                                : 'border-border/80 text-foreground/85 hover:border-ember/60 hover:text-ember'
                                    )}
                                >
                                    <span className='block font-medium'>
                                        {state.overdriveRemainingSec > 0
                                            ? `Overdrive Active (${Math.ceil(state.overdriveRemainingSec)}s)`
                                            : state.overdriveCooldownSec > 0
                                                ? `Market Overdrive (${Math.ceil(state.overdriveCooldownSec)}s)`
                                                : 'Market Overdrive'}
                                    </span>
                                    <span className='hidden text-[0.55rem] text-muted-foreground sm:block'>
                                        {OVERDRIVE_DURATION_SEC}s · +65% ES, +45% W · −Stab, −Sol
                                    </span>
                                </button>
                                {(state.overdriveRemainingSec > 0 || state.overdriveCooldownSec > 0) && (
                                    <div className='mt-1 h-0.5 w-full bg-foreground/10'>
                                        <div
                                            style={{
                                                width: state.overdriveRemainingSec > 0
                                                    ? `${(state.overdriveRemainingSec / OVERDRIVE_DURATION_SEC) * 100}%`
                                                    : `${((OVERDRIVE_COOLDOWN_SEC - state.overdriveCooldownSec) / OVERDRIVE_COOLDOWN_SEC) * 100}%`
                                            }}
                                            className={cn(
                                                'h-full transition-all duration-150',
                                                state.overdriveRemainingSec > 0 ? 'bg-ember' : 'bg-foreground/30'
                                            )}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Alignment Filter Tabs */}
                    <div className='flex items-center justify-between border-b border-border/60 px-5 py-2'>
                        <div className='flex gap-2'>
                            {(['all', 'socialism', 'barbarism'] as const).map(tab => (
                                <button
                                    key={tab}
                                    type='button'
                                    onClick={() => setFilter(tab)}
                                    className={cn(
                                        'label-caps px-2.5 py-1 text-[0.58rem] transition-colors',
                                        filter === tab
                                            ? tab === 'barbarism'
                                                ? 'border border-ember/70 text-ember'
                                                : 'border border-flare/70 text-flare'
                                            : 'border border-transparent text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    {tab === 'all' ? 'All Systems' : tab === 'socialism' ? 'Commons' : 'Capital'}
                                </button>
                            ))}
                        </div>
                        <span className='mono-note text-[0.62rem] text-muted-foreground'>
                            {viewedStageDef.name}
                        </span>
                    </div>

                    {/* Scrollable Upgrades List */}
                    <div className='flex-1 divide-y divide-border/50 overflow-y-auto px-5 py-2'>
                        {stageUpgrades.map(u => {
                            const count = state.owned[u.id] ?? 0
                            const cost = getUpgradeCost(u, count)
                            const affordable = canBuyUpgrade(state, u.id)
                            const effectiveSolCost = getEffectiveSolidarityCost(state, u)
                            const capitalVetoActive = u.alignment === 'socialism' && effectiveSolCost > (u.solidarityCost ?? 0)
                            const solidarityLocked = effectiveSolCost > 0 && state.solidarity < effectiveSolCost
                            const effectiveRelDelta = getEffectiveRelationsDelta(u, state.activeStage)
                            const isPastStage = u.stage !== state.activeStage
                            const isSoc = u.alignment === 'socialism'
                            const isBarb = u.alignment === 'barbarism'
                            const isFlashing = Boolean(purchasedFlash[u.id])
                            const isNewEraUnlock = Boolean(newUpgradeIds[u.id])

                            const canExpr = isBarb && count > 0 && canExpropriateUpgrade(state, u.id)
                            const canPriv = isSoc && count > 0 && canPrivatizeUpgrade(state, u.id)
                            const exprCost = isBarb ? getExpropriateCost(u) : 0
                            const privRefund = isSoc ? getPrivatizeRefund(u) : 0

                            return (
                                <div
                                    key={u.id}
                                    className={cn(
                                        'relative overflow-hidden py-3.5',
                                        isFlashing && 'umbra-purchase-flash',
                                        isFlashing && (isBarb ? 'text-ember' : 'text-flare'),
                                        isNewEraUnlock && 'bg-flare/[0.04]'
                                    )}
                                >
                                    <button
                                        type='button'
                                        disabled={!affordable}
                                        onClick={() => onBuy(u.id, u.alignment)}
                                        className={cn(
                                            'group flex w-full flex-col gap-1.5 text-left transition-opacity',
                                            !affordable && 'opacity-55'
                                        )}
                                    >
                                        <div className='flex items-baseline justify-between gap-2'>
                                            <div className='flex items-baseline gap-2'>
                                                <span
                                                    className={cn(
                                                        'h-1.5 w-1.5 shrink-0 rounded-full',
                                                        isSoc ? 'bg-flare' : isBarb ? 'bg-ember' : 'bg-foreground/50'
                                                    )}
                                                />
                                                <span className='font-medium text-sm text-foreground group-hover:text-flare transition-colors'>
                                                    {u.name}
                                                </span>
                                                {isNewEraUnlock && (
                                                    <span className='label-caps border border-flare/60 bg-flare/15 px-1.5 py-0.5 text-[0.48rem] leading-none text-flare'>
                                                        New
                                                    </span>
                                                )}
                                                {count > 0 && (
                                                    <span className='mono-note text-[0.62rem] text-muted-foreground'>
                                                        ×{count}
                                                    </span>
                                                )}
                                            </div>
                                            <span
                                                className={cn(
                                                    'mono-note shrink-0 text-xs',
                                                    affordable ? 'text-flare' : 'text-muted-foreground'
                                                )}
                                            >
                                                {formatSurplus(cost)} ES
                                            </span>
                                        </div>

                                        <p className='text-xs text-muted-foreground'>
                                            {u.flavor}
                                        </p>

                                        <div className='flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.6rem]'>
                                            <span className='text-foreground/80'>
                                                +{formatPower(u.powerPerSec)}/s
                                            </span>
                                            <span className='text-foreground/70'>
                                                +{formatSurplus(u.surplusPerSec)} ES/s
                                            </span>
                                            {u.clickSurplusBonus > 0 && (
                                                <span className='text-foreground/65'>
                                                    +{formatSurplus(u.clickSurplusBonus)}/click
                                                </span>
                                            )}
                                            {u.solidarityPerSec !== 0 && (
                                                <span className={u.solidarityPerSec > 0 ? 'text-flare/85' : 'text-ember/90'}>
                                                    {u.solidarityPerSec > 0 ? '+' : '−'}
                                                    {Math.abs(u.solidarityPerSec).toFixed(Math.abs(u.solidarityPerSec) < 0.1 ? 2 : 1)} Sol/s
                                                </span>
                                            )}
                                            {u.relationsDelta !== 0 && (
                                                isPastStage ? (
                                                    <span className='text-muted-foreground/70'>
                                                        Past stage · 0 Rel
                                                    </span>
                                                ) : (
                                                    <span className={effectiveRelDelta > 0 ? 'text-flare' : 'text-ember'}>
                                                        {effectiveRelDelta > 0 ? `+${effectiveRelDelta} Socialism` : `+${Math.abs(effectiveRelDelta)} Barbarism`}
                                                    </span>
                                                )
                                            )}
                                            {u.stabilityPerSec !== 0 && !state.filterCleared && (
                                                <span className={u.stabilityPerSec > 0 ? 'text-flare/90' : 'text-ember'}>
                                                    {u.stabilityPerSec > 0 ? '+' : '−'}
                                                    {Math.abs(u.stabilityPerSec).toFixed(Math.abs(u.stabilityPerSec) < 0.01 ? 3 : 2)}%/s Stab
                                                </span>
                                            )}
                                            {u.clearsFilterAtRelations !== undefined && !state.filterCleared && (
                                                <span className='text-flare'>
                                                    Clears Filter (R ≥ +{u.clearsFilterAtRelations})
                                                </span>
                                            )}
                                            {effectiveSolCost > 0 && (
                                                <span className={solidarityLocked ? 'text-ember' : 'text-flare'}>
                                                    {capitalVetoActive
                                                        ? `Capital Veto: Costs ${effectiveSolCost} Sol (Strike waives)`
                                                        : `Costs ${effectiveSolCost} Solidarity`}
                                                </span>
                                            )}
                                        </div>
                                    </button>

                                    {count > 0 && (isBarb || isSoc) && (
                                        <div className='mt-2 flex items-center justify-end'>
                                            {isBarb ? (
                                                <button
                                                    type='button'
                                                    disabled={!canExpr}
                                                    onClick={() => onExpropriate(u.id)}
                                                    title='Dismantle 1 Capital unit into public stewardship: shifts Relations toward Socialism, adds +2 Solidarity, and reduces Class Friction.'
                                                    className={cn(
                                                        'mono-note border px-2 py-0.5 text-[0.56rem] transition-colors',
                                                        canExpr
                                                            ? 'border-flare/45 text-flare/90 hover:border-flare hover:bg-flare/10'
                                                            : 'cursor-not-allowed border-border/40 text-muted-foreground/50'
                                                    )}
                                                >
                                                    Expropriate 1× (−{formatSurplus(exprCost)} ES)
                                                </button>
                                            ) : (
                                                <button
                                                    type='button'
                                                    disabled={!canPriv}
                                                    onClick={() => onPrivatize(u.id)}
                                                    title='Sell off 1 Commons unit for immediate ES: shifts Relations toward Barbarism, costs −3 Solidarity, and reduces Class Friction.'
                                                    className='mono-note border border-ember/45 px-2 py-0.5 text-[0.56rem] text-ember/90 transition-colors hover:border-ember hover:bg-ember/10'
                                                >
                                                    Privatize 1× (+{formatSurplus(privRefund)} ES)
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                        {nextEraK !== null && (
                            <div className='py-3 text-center font-mono text-[0.62rem] text-muted-foreground'>
                                Next era unlocks at K {nextEraK.toFixed(2)}
                            </div>
                        )}
                    </div>

                    {/* Footer Controls */}
                    <div className='flex items-center justify-between border-t border-border/60 px-5 py-2.5 text-xs text-muted-foreground'>
                        <div className='flex items-center gap-4'>
                            <button
                                type='button'
                                onClick={toggleMute}
                                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                                className='flex items-center gap-1.5 font-mono text-[0.65rem] hover:text-flare transition-colors'
                            >
                                {muted ? <VolumeX className='size-3.5' /> : <Volume2 className='size-3.5' />}
                                <span>{muted ? 'Muted' : 'Audio'}</span>
                            </button>

                            <button
                                type='button'
                                onClick={onReset}
                                className={cn(
                                    'flex items-center gap-1.5 font-mono text-[0.65rem] transition-colors',
                                    confirmReset ? 'text-ember' : 'hover:text-foreground'
                                )}
                            >
                                <RotateCcw className='size-3.5' />
                                <span>{confirmReset ? 'Confirm Reset?' : 'Reset Run'}</span>
                            </button>

                            <button
                                type='button'
                                onClick={() => setArchiveOpen(true)}
                                className='flex items-center gap-1.5 font-mono text-[0.65rem] hover:text-flare transition-colors'
                            >
                                <Award className='size-3.5' />
                                <span>Endings {Object.keys(archive).length}/{ENDING_ORDER.length}</span>
                            </button>
                        </div>

                        {process.env.NEXT_PUBLIC_ITCH_BUILD === '1' ? (
                            <a
                                href='https://ozymandias.games'
                                target='_blank'
                                rel='noreferrer'
                                className='label-caps text-[0.6rem] text-muted-foreground hover:text-flare transition-colors'
                            >
                                ozymandias.games ↗
                            </a>
                        ) : (
                            <UmbraLink
                                href='/'
                                className='label-caps text-[0.6rem] text-muted-foreground hover:text-flare transition-colors'
                            >
                                Theory &amp; Chart ↗
                            </UmbraLink>
                        )}
                    </div>
                </aside>
            </div>

            {activeCrisis && !endingDef && (
                <div
                    data-game-ui='true'
                    role='dialog'
                    aria-modal='true'
                    aria-label={activeCrisis.title}
                    className='fixed inset-0 z-50 flex items-center justify-center bg-void/80 p-4 backdrop-blur-md'
                >
                    <div className='w-full max-w-lg border border-flare/60 bg-void/95 p-7 md:p-9'>
                        <div className='flex items-center justify-between gap-2'>
                            <p className='label-caps text-[0.62rem] text-flare'>
                                Historical Juncture · {activeCrisis.yearLabel}
                            </p>
                            {!popupReady && (
                                <span className='mono-note text-[0.58rem] text-muted-foreground/80'>
                                    Unlocking choices…
                                </span>
                            )}
                        </div>
                        <h3 className='display-serif mt-2 text-3xl text-foreground'>
                            {activeCrisis.title}
                        </h3>
                        <p className='mt-3 text-sm leading-relaxed text-muted-foreground'>
                            {activeCrisis.prompt}
                        </p>

                        <div className='mt-6 space-y-3'>
                            {activeCrisis.choices.map((choice, idx) => {
                                const isSoc = choice.alignment === 'socialism'

                                return (
                                    <button
                                        key={choice.id}
                                        type='button'
                                        disabled={!popupReady}
                                        onClick={() => onResolveCrisis(idx)}
                                        className={cn(
                                            'flex w-full flex-col gap-1 border p-4 text-left transition-all',
                                            !popupReady
                                                ? 'cursor-not-allowed opacity-50'
                                                : isSoc
                                                    ? 'border-flare/45 hover:border-flare hover:bg-flare/10'
                                                    : 'border-ember/45 hover:border-ember hover:bg-ember/10',
                                            !popupReady && (isSoc ? 'border-flare/30' : 'border-ember/30')
                                        )}
                                    >
                                        <span className={cn('font-medium text-sm', isSoc ? 'text-flare' : 'text-ember')}>
                                            {choice.label}
                                        </span>
                                        <span className='mono-note text-[0.68rem] text-muted-foreground'>
                                            {choice.summary}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}

            {endingDef && (
                <div
                    data-game-ui='true'
                    role='dialog'
                    aria-modal='true'
                    aria-label={endingDef.title}
                    className='fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-md'
                >
                    <div className='max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-border/80 bg-void/95 p-7 md:p-9'>
                        <p
                            className={cn(
                                'label-caps text-[0.65rem]',
                                endingDef.id === 'universal-commons'
                                    ? 'text-flare'
                                    : endingDef.id === 'unfinished-dialectic'
                                        ? 'text-foreground/80'
                                        : 'text-ember'
                            )}
                        >
                            {endingDef.badge}
                        </p>

                        <h2 className='display-serif mt-2 text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.04] text-foreground'>
                            {endingDef.title}
                        </h2>
                        <p className='mono-note mt-1 text-xs text-muted-foreground'>
                            {endingDef.subtitle}
                        </p>

                        <EndingIllustration endingId={endingDef.id} className='mt-4' />

                        <p className='mt-4 text-sm leading-relaxed text-foreground/85'>
                            {endingDef.epitaph}
                        </p>

                        <blockquote className='mt-5 border-l border-flare/50 pl-4 font-serif italic text-base text-foreground/80'>
                            {endingDef.quote}
                        </blockquote>

                        <div className='mt-6 border border-border/60 bg-void/70 p-4'>
                            <div className='mb-2 flex items-center justify-between font-mono text-[0.62rem] text-muted-foreground'>
                                <span>Kardashev Trajectory</span>
                                <span>
                                    Final K = {stats.kardashev.toFixed(3)} · {formatDuration(state.elapsedSec)}
                                </span>
                            </div>
                            <EndingTrajectoryChart
                                history={state.history}
                                relations={state.relations}
                                finalK={stats.kardashev}
                                elapsedSec={state.elapsedSec}
                            />
                        </div>

                        {/* Run Breakdown */}
                        <div className='mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3'>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Total Clicks</span>
                                <span className='mono-note text-xs text-foreground'>{state.clickCount.toLocaleString('en-US')}</span>
                            </div>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Structures Active</span>
                                <span className='mono-note text-xs text-foreground'>
                                    {Object.values(state.owned).reduce((sum, n) => sum + n, 0).toLocaleString('en-US')}
                                </span>
                            </div>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Capital Rent Siphoned</span>
                                <span className={cn('mono-note text-xs', state.totalRentSiphoned > 0 ? 'text-ember' : 'text-foreground/75')}>
                                    {formatSurplus(state.totalRentSiphoned)} ES
                                </span>
                            </div>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Peak Solidarity</span>
                                <span className='mono-note text-xs text-flare'>{Math.floor(state.peakSolidarity).toLocaleString('en-US')}</span>
                            </div>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Lowest Biosphere</span>
                                <span className={cn('mono-note text-xs', state.lowestStability < 30 ? 'text-ember' : 'text-foreground')}>
                                    {state.lowestStability.toFixed(1)}%
                                </span>
                            </div>
                            <div className='border border-border/50 bg-void/60 px-3 py-2'>
                                <span className='label-caps block text-[0.52rem] text-muted-foreground'>Property Shifts</span>
                                <span className='mono-note text-xs text-foreground'>
                                    {state.expropriations} Expr · {state.privatizations} Priv
                                </span>
                            </div>
                        </div>

                        <div className='mt-6 flex flex-wrap items-center justify-between gap-3'>
                            <div className='flex flex-wrap items-center gap-3'>
                                <button
                                    type='button'
                                    disabled={!popupReady}
                                    onClick={() => {
                                        if (!popupReady) return
                                        commitState(createInitialState(), true)
                                    }}
                                    className={cn(
                                        'label-caps border border-flare bg-flare/15 px-5 py-2.5 text-[0.65rem] text-flare transition-all',
                                        !popupReady ? 'cursor-not-allowed opacity-50' : 'hover:bg-flare/25'
                                    )}
                                >
                                    Begin New History
                                </button>

                                {endingDef.id !== 'great-filter-collapse' && (
                                    <button
                                        type='button'
                                        disabled={!popupReady}
                                        onClick={() => {
                                            if (!popupReady) return
                                            commitState(dismissEnding(stateRef.current), true)
                                        }}
                                        className={cn(
                                            'label-caps border border-border px-5 py-2.5 text-[0.65rem] text-muted-foreground transition-all',
                                            !popupReady ? 'cursor-not-allowed opacity-50' : 'hover:border-foreground/50 hover:text-foreground'
                                        )}
                                    >
                                        Inspect Cosmos
                                    </button>
                                )}
                            </div>

                            <span className='mono-note text-[0.62rem] text-muted-foreground'>
                                Archive: {Object.keys(archive).length} / {ENDING_ORDER.length} Endings
                            </span>
                        </div>
                    </div>
                </div>
            )}
            {archiveOpen && (
                <div
                    data-game-ui='true'
                    role='dialog'
                    aria-modal='true'
                    aria-label='Ending Archive'
                    className='fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-md'
                >
                    <div className='max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-border/80 bg-void/95 p-6 md:p-8'>
                        <div className='flex items-start justify-between gap-4'>
                            <div>
                                <p className='label-caps text-[0.6rem] text-flare'>
                                    Historical Archive · {Object.keys(archive).length} / {ENDING_ORDER.length} Unlocked
                                </p>
                                <h2 className='display-serif mt-1 text-3xl text-foreground'>
                                    Recorded Endings
                                </h2>
                            </div>
                            <button
                                type='button'
                                onClick={() => setArchiveOpen(false)}
                                aria-label='Close Ending Archive'
                                className='border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-flare/60 hover:text-flare'
                            >
                                <X className='size-4' />
                            </button>
                        </div>

                        <div className='mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2'>
                            {ENDING_ORDER.map(id => {
                                const def = ENDINGS[id]
                                const record = archive[id]

                                return (
                                    <div
                                        key={id}
                                        className={cn(
                                            'flex flex-col justify-between border p-4',
                                            record
                                                ? id === 'universal-commons'
                                                    ? 'border-flare/50 bg-flare/[0.03]'
                                                    : id === 'unfinished-dialectic'
                                                        ? 'border-border/80 bg-foreground/[0.02]'
                                                        : 'border-ember/50 bg-ember/[0.03]'
                                                : 'border-border/40 bg-void/60 opacity-65'
                                        )}
                                    >
                                        {record ? (
                                            <>
                                                <div>
                                                    <p
                                                        className={cn(
                                                            'label-caps text-[0.55rem]',
                                                            id === 'universal-commons'
                                                                ? 'text-flare'
                                                                : id === 'unfinished-dialectic'
                                                                    ? 'text-foreground/80'
                                                                    : 'text-ember'
                                                        )}
                                                    >
                                                        {def.badge}
                                                    </p>
                                                    <h3 className='display-serif mt-1 text-xl text-foreground'>
                                                        {def.title}
                                                    </h3>
                                                    <EndingIllustration endingId={id} compact className='mt-2.5' />
                                                    <p className='mt-2.5 font-serif italic text-xs text-foreground/75'>
                                                        {def.quote}
                                                    </p>
                                                </div>
                                                <div className='mt-3 flex items-center justify-between border-t border-border/40 pt-2 font-mono text-[0.58rem] text-muted-foreground'>
                                                    <span>Best {formatDuration(record.bestElapsedSec)} · K {record.finalK.toFixed(2)}</span>
                                                    <span>{record.runs}×</span>
                                                </div>
                                            </>
                                        ) : (
                                            <div className='flex h-full flex-col justify-between py-2'>
                                                <div>
                                                    <p className='label-caps text-[0.55rem] text-muted-foreground'>
                                                        Locked Ending
                                                    </p>
                                                    <h3 className='display-serif mt-1 text-xl text-muted-foreground/70'>
                                                        Undiscovered
                                                    </h3>
                                                </div>
                                                <p className='mono-note mt-4 text-[0.62rem] text-muted-foreground'>
                                                    {ENDING_HINTS[id]}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </main>
    )
}

const InfoTip: FC<{
    label: string
    tip: string
    className?: string
    position?: 'top' | 'bottom'
    align?: 'left' | 'center'
}> = ({ label, tip, className, position = 'bottom', align = 'center' }): ReactNode => (
    <span
        data-game-ui='true'
        tabIndex={0}
        title={tip}
        className={cn(
            'group/tip pointer-events-auto relative inline-block cursor-help underline decoration-border/70 decoration-dotted underline-offset-2 outline-none',
            className
        )}
    >
        {label}
        <span
            role='tooltip'
            className={cn(
                'pointer-events-none absolute z-50 w-56 border border-border/80 bg-void/95 px-2.5 py-1.5 font-mono text-[0.6rem] font-normal normal-case leading-relaxed tracking-normal text-foreground/90 opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100',
                position === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
                align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2'
            )}
        >
            {tip}
        </span>
    </span>
)

const EndingTrajectoryChart: FC<{
    history: GameState['history']
    relations: number
    finalK: number
    elapsedSec: number
}> = ({ history, relations, finalK, elapsedSec }): ReactNode => {
    const w = 520
    const h = 110
    const last = history[history.length - 1]
    const samples = !last || elapsedSec > last.elapsedSec || Math.abs(finalK - last.k) > 0.001
        ? [...history, { elapsedSec: Math.max(elapsedSec, (last?.elapsedSec ?? 0) + 1), k: finalK, relations, stability: last?.stability ?? 100 }]
        : history
    const series = samples.length >= 2 ? samples : [{ elapsedSec: 0, k: 0, relations, stability: 100 }, ...samples]
    const maxSec = Math.max(1, series[series.length - 1]?.elapsedSec ?? 1)
    const minK = 0
    const maxK = Math.max(3.05, ...series.map(pt => pt.k))

    const points = series
        .map(pt => {
            const x = 8 + (pt.elapsedSec / maxSec) * (w - 16)
            const y = h - 10 - ((pt.k - minK) / (maxK - minK)) * (h - 20)

            return `${x.toFixed(1)},${y.toFixed(1)}`
        })
        .join(' ')

    const stroke = relations >= 25 ? 'oklch(0.84 0.14 78)' : relations <= -25 ? 'oklch(0.62 0.16 32)' : 'oklch(0.9 0.01 80)'

    return (
        <svg viewBox={`0 0 ${w} ${h}`} className='h-24 w-full'>
            <line x1={8} y1={h - 10} x2={w - 8} y2={h - 10} stroke='rgba(255,255,255,0.1)' />
            <polyline fill='none' stroke={stroke} strokeWidth='2' points={points} />
        </svg>
    )
}
