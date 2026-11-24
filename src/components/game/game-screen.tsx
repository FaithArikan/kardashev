import type { FC, ReactNode } from 'react'
import type { Alignment, GameState, StageId } from '@/lib/game/types'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, VolumeX, RotateCcw, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { UmbraLink } from '@/components/generals/umbra-link'
import { setBoost, setCameraOverride, subscribeFrame } from '@/lib/universe/store'
import {
    setGameBridgeActive,
    setGameBridgeState,
    setGameClickHandler,
    triggerGameClickPulse
} from '@/lib/universe/game-bridge'
import { CRISES, ENDINGS, STAGE_ORDER, STAGES, UPGRADES } from '@/lib/game/content'
import { kardashevToPower } from '@/lib/kardashev'
import {
    ascendStage,
    buyUpgrade,
    canBuyUpgrade,
    clickCelestial,
    createInitialState,
    deserializeState,
    dismissEnding,
    formatDuration,
    formatPower,
    formatSurplus,
    getDerivedStats,
    getUpgradeCost,
    resolveCrisis,
    serializeState,
    setViewedStage,
    STORAGE_KEY,
    STRIKE_COOLDOWN_SEC,
    STRIKE_DURATION_SEC,
    tickGame,
    triggerGeneralStrike
} from '@/lib/game/engine'
import { createGameAudio, type GameAudio } from '@/lib/game/audio'

interface ClickPulseText {
    id: number
    x: number
    y: number
    amount: string
    rentNote: string | null
}

type FilterTab = 'all' | 'socialism' | 'barbarism'

export const GameScreen: FC = (): ReactNode => {
    const [state, setState] = useState<GameState>(() => createInitialState())
    const [filter, setFilter] = useState<FilterTab>('all')
    const [muted, setMuted] = useState(false)
    const [confirmReset, setConfirmReset] = useState(false)
    const [historyOpen, setHistoryOpen] = useState(false)
    const [isLocalhost, setIsLocalhost] = useState(false)
    const [debugOpen, setDebugOpen] = useState(true)
    const [pulses, setPulses] = useState<Array<ClickPulseText>>([])

    const stateRef = useRef<GameState>(state)
    const audioRef = useRef<GameAudio | null>(null)
    const pulseIdRef = useRef(0)
    const lastSyncMsRef = useRef(0)
    const lastSaveMsRef = useRef(0)
    const prevTimeRef = useRef(0)
    const prevCrisisRef = useRef<string | null>(null)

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

    // Load saved progress & activate 3D celestial universe
    useEffect(() => {
        const audio = createGameAudio()
        audioRef.current = audio

        try {
            const saved = deserializeState(window.localStorage.getItem(STORAGE_KEY))

            if (saved) {
                stateRef.current = saved
                setState(saved)
            }
        }
        catch {
            // Ignore storage access errors
        }

        setGameBridgeActive(true)
        const host = window.location.hostname
        setIsLocalhost(host === 'localhost' || host === '127.0.0.1' || host === '[::1]')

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

    // Play restrained cue when a new dialectical crisis appears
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
        const rentNote = result.siphonedByCapital >= 0.5
            ? `−${formatSurplus(result.siphonedByCapital)} rent`
            : null

        setPulses(prev => [
            ...prev.slice(-7),
            {
                id,
                x: clientX,
                y: clientY,
                amount: `+${formatSurplus(result.gainedSurplus)}`,
                rentNote
            }
        ])

        window.setTimeout(() => {
            setPulses(prev => prev.filter(p => p.id !== id))
        }, 900)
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

    const onBuy = (id: string, alignment: Alignment): void => {
        const next = buyUpgrade(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next, true)
        audioRef.current?.playPurchase(alignment)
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

    const onSelectStage = (id: StageId): void => {
        const next = setViewedStage(stateRef.current, id)

        if (next === stateRef.current) return

        commitState(next)
    }

    const onResolveCrisis = (choiceIndex: number): void => {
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

    const debugJump = (stageId: StageId, targetK: number, surplus: number, solidarity: number): void => {
        const cur = stateRef.current
        const stageIdx = STAGE_ORDER.indexOf(stageId)
        const unlockedStages = STAGE_ORDER.slice(0, stageIdx + 1)
        const resolvedCrises = CRISES.filter(c => c.triggerK <= targetK).map(c => c.id)

        const next: GameState = {
            ...cur,
            activeStage: stageId,
            viewedStage: stageId,
            unlockedStages,
            powerWatts: kardashevToPower(targetK),
            energySurplus: targetK === 0 ? 0 : Math.max(cur.energySurplus, surplus),
            solidarity: targetK === 0 ? 0 : Math.max(cur.solidarity, solidarity),
            filterCleared: stageId === 'sun' || stageId === 'blackhole',
            activeCrisisId: null,
            resolvedCrises,
            ending: null,
            endingDismissed: false
        }

        commitState(next, false)
    }

    const debugAddSurplus = (): void => {
        const cur = stateRef.current
        const stage = STAGES[cur.activeStage]
        const bonus = Math.max(1000, stage.ascensionCost > 0 ? Math.ceil(stage.ascensionCost * 0.5) : 50000000000)

        commitState({
            ...cur,
            energySurplus: cur.energySurplus + bonus,
            totalSurplusEarned: cur.totalSurplusEarned + bonus
        }, false)
    }

    const debugToggleStability = (): void => {
        const cur = stateRef.current

        commitState({
            ...cur,
            filterCleared: false,
            stability: cur.stability <= 40 ? 100 : 30
        }, false)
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
                        className='animate-in fade-out slide-out-to-top-8 duration-700 absolute -translate-x-1/2 -translate-y-full text-center'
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
                {/* =========================================================
                    LEFT / TOP OPEN 3D STAGE (62% Desktop · Top 44% Mobile)
                   ========================================================= */}
                <section className='relative flex h-[44svh] w-full flex-col justify-between px-5 pb-3 pt-16 md:h-full md:w-[62%] md:px-10 md:pb-7 md:pt-20'>
                    {/* Top Telemetry + Stage Ribbon */}
                    <div className='pointer-events-none flex flex-col gap-3'>
                        {/* Celestial Stage Ribbon */}
                        <div
                            data-game-ui='true'
                            className='pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2'
                        >
                            {STAGE_ORDER.map(id => {
                                const def = STAGES[id]
                                const unlocked = state.unlockedStages.includes(id)
                                const viewed = state.viewedStage === id
                                const isActive = state.activeStage === id

                                return (
                                    <button
                                        key={id}
                                        type='button'
                                        disabled={!unlocked}
                                        onClick={() => onSelectStage(id)}
                                        className={cn(
                                            'mono-note border px-2.5 py-1 text-[0.62rem] tracking-wider transition-colors',
                                            viewed
                                                ? 'border-flare bg-flare/15 text-flare'
                                                : unlocked
                                                    ? 'border-border/70 bg-void/65 text-foreground/80 hover:border-flare/50'
                                                    : 'cursor-not-allowed border-border/30 bg-void/30 text-muted-foreground/40'
                                        )}
                                    >
                                        {def.roman}. {def.name}
                                        {isActive && ' ·'}
                                    </button>
                                )
                            })}
                        </div>

                        {/* Giant K Readout */}
                        <div className='flex flex-wrap items-baseline gap-x-6 gap-y-1'>
                            <div>
                                <p className='label-caps text-[0.58rem] text-muted-foreground'>
                                    Kardashev Index · {viewedStageDef.name}
                                </p>
                                <h1 className='display-serif tabular-nums text-[clamp(2.4rem,6vw,5.4rem)] leading-[0.95] text-foreground'>
                                    K {fullK}
                                </h1>
                            </div>

                            <div className='flex flex-wrap items-center gap-x-5 gap-y-1 text-xs'>
                                <div>
                                    <span className='label-caps block text-[0.55rem] text-muted-foreground'>Output</span>
                                    <span className='mono-note text-foreground/90'>
                                        {formatPower(state.powerWatts)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-flare/80'>
                                        +{formatPower(stats.powerPerSec)}/s
                                    </span>
                                </div>
                                <div>
                                    <span className='label-caps block text-[0.55rem] text-muted-foreground'>Surplus</span>
                                    <span className='mono-note text-flare'>
                                        {formatSurplus(state.energySurplus)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-muted-foreground'>
                                        +{formatSurplus(stats.surplusPerSec)}/s
                                    </span>
                                </div>
                                <div>
                                    <span className='label-caps block text-[0.55rem] text-muted-foreground'>Solidarity</span>
                                    <span className='mono-note text-foreground/90'>
                                        {Math.floor(state.solidarity)}
                                    </span>
                                    <span className='mono-note ml-1.5 text-[0.62rem] text-muted-foreground'>
                                        ×{stats.solidarityMultiplier.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom-Left Gauges & Historical Dispatch */}
                    <div className='pointer-events-none space-y-2.5'>
                        <div className='grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2'>
                            {/* Relations of Production Gauge */}
                            <div className='border border-border/60 bg-void/65 px-3.5 py-2.5 backdrop-blur-sm'>
                                <div className='flex items-baseline justify-between gap-2'>
                                    <span className='label-caps text-[0.56rem] text-muted-foreground'>
                                        Relations
                                    </span>
                                    <span
                                        className={cn(
                                            'mono-note text-[0.65rem]',
                                            isSocialist ? 'text-flare' : isBarbaric ? 'text-ember' : 'text-foreground/80'
                                        )}
                                    >
                                        {stats.ideologyLabel} ({state.relations > 0 ? `+${Math.round(state.relations)}` : Math.round(state.relations)})
                                    </span>
                                </div>
                                <div className='relative mt-2 h-1 w-full bg-foreground/10'>
                                    <div className='absolute left-1/2 top-0 h-full w-px bg-foreground/30' />
                                    <div
                                        style={{ left: `${relationsPercent}%` }}
                                        className={cn(
                                            'absolute top-1/2 h-2.5 w-1.5 -translate-x-1/2 -translate-y-1/2 transition-all duration-300',
                                            isSocialist ? 'bg-flare' : isBarbaric ? 'bg-ember' : 'bg-foreground'
                                        )}
                                    />
                                </div>
                                <div className='mt-1 flex justify-between font-mono text-[0.55rem] text-muted-foreground'>
                                    <span>Barbarism</span>
                                    <span>Socialism</span>
                                </div>
                            </div>

                            {/* Biosphere / Filter Stability Gauge */}
                            <div className='border border-border/60 bg-void/65 px-3.5 py-2.5 backdrop-blur-sm'>
                                <div className='flex items-baseline justify-between gap-2'>
                                    <span className='label-caps text-[0.56rem] text-muted-foreground'>
                                        {state.filterCleared ? 'Great Filter Overcome' : 'Biosphere Stability'}
                                    </span>
                                    <span
                                        className={cn(
                                            'mono-note text-[0.65rem]',
                                            state.filterCleared
                                                ? 'text-flare'
                                                : state.stability < 30
                                                    ? 'text-ember animate-pulse'
                                                    : 'text-foreground/85'
                                        )}
                                    >
                                        {state.filterCleared ? 'Secured' : `${state.stability.toFixed(1)}%`}
                                    </span>
                                </div>
                                <div className='mt-2 h-1 w-full bg-foreground/10'>
                                    <div
                                        style={{ width: `${state.filterCleared ? 100 : state.stability}%` }}
                                        className={cn(
                                            'h-full transition-all duration-300',
                                            state.filterCleared
                                                ? 'bg-flare'
                                                : state.stability < 30
                                                    ? 'bg-ember'
                                                    : 'bg-foreground/75'
                                        )}
                                    />
                                </div>
                                <div className='mt-1 flex justify-between font-mono text-[0.55rem] text-muted-foreground'>
                                    <span>
                                        {stats.capitalRentRate > 0
                                            ? `Capital Rent: ${Math.round(stats.capitalRentRate * 100)}%`
                                            : 'No Rent Siphon'}
                                    </span>
                                    <span>{formatDuration(state.elapsedSec)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Historical Dispatch Ticker */}
                        <div
                            data-game-ui='true'
                            className='pointer-events-auto max-w-xl border border-border/60 bg-void/70 backdrop-blur-sm'
                        >
                            {historyOpen && (
                                <div className='max-h-36 space-y-1.5 overflow-y-auto border-b border-border/50 px-3.5 py-2.5'>
                                    {state.dispatches.slice(1, 14).map(d => (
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
                                className='flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left'
                            >
                                <span
                                    className={cn(
                                        'mono-note truncate text-[0.68rem]',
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

                {/* =========================================================
                    RIGHT / BOTTOM COMMAND RAIL (38% Desktop · 56% Mobile)
                   ========================================================= */}
                <aside
                    data-game-ui='true'
                    className='flex h-[56svh] w-full flex-col border-t border-border/70 bg-void/80 backdrop-blur-md md:h-full md:w-[38%] md:border-l md:border-t-0 md:pt-16'
                >
                    {/* Active Stage Header & Ascension Project */}
                    <div className='border-b border-border/60 px-5 py-4'>
                        <div className='flex items-baseline justify-between gap-2'>
                            <h2 className='display-serif text-2xl text-foreground'>
                                {activeStageDef.roman}. {activeStageDef.name}
                            </h2>
                            <span className='mono-note text-[0.65rem] text-muted-foreground'>
                                Target K {activeStageDef.targetK.toFixed(2)}
                            </span>
                        </div>
                        <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                            {activeStageDef.epigraph}
                        </p>

                        {/* Stage Progress Bar */}
                        <div className='mt-3 h-1 w-full bg-foreground/10'>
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
                                    'mt-3 flex w-full items-center justify-between border px-3.5 py-2.5 text-left transition-all duration-300',
                                    stats.canAscend
                                        ? 'border-flare bg-flare/15 text-flare hover:bg-flare/25'
                                        : 'cursor-not-allowed border-border/60 bg-void/50 text-muted-foreground'
                                )}
                            >
                                <div>
                                    <span className='label-caps block text-[0.58rem]'>
                                        {stats.canAscend ? 'Ready for Transition' : `Next Body · ${stats.nextStage.name}`}
                                    </span>
                                    <span className='mono-note text-xs'>
                                        {activeStageDef.nextProjectName}
                                    </span>
                                </div>
                                <div className='text-right font-mono text-[0.65rem]'>
                                    <div>K ≥ {activeStageDef.targetK.toFixed(2)}</div>
                                    <div>{formatSurplus(activeStageDef.ascensionCost)} ES</div>
                                </div>
                            </button>
                        )}

                        {/* Tactical Action: General Strike */}
                        <div className='mt-3 flex items-center justify-between gap-3'>
                            <button
                                type='button'
                                disabled={state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0}
                                onClick={onStrike}
                                className={cn(
                                    'mono-note flex-1 border px-3 py-1.5 text-[0.66rem] transition-colors',
                                    state.strikeRemainingSec > 0
                                        ? 'border-flare bg-flare/20 text-flare'
                                        : state.strikeCooldownSec > 0
                                            ? 'cursor-not-allowed border-border/50 text-muted-foreground'
                                            : 'border-border/80 text-foreground/85 hover:border-flare/60 hover:text-flare'
                                )}
                            >
                                {state.strikeRemainingSec > 0
                                    ? `General Strike Active (${Math.ceil(state.strikeRemainingSec)}s · 0% Rent)`
                                    : state.strikeCooldownSec > 0
                                        ? `Organize General Strike (${Math.ceil(state.strikeCooldownSec)}s)`
                                        : `Call General Strike (${STRIKE_DURATION_SEC}s · +Solidarity, Halts Rent)`}
                            </button>
                        </div>
                        {(state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0) && (
                            <div className='mt-1.5 h-0.5 w-full bg-foreground/10'>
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
                            const solidarityLocked = u.solidarityCost !== undefined && state.solidarity < u.solidarityCost
                            const isSoc = u.alignment === 'socialism'
                            const isBarb = u.alignment === 'barbarism'

                            return (
                                <button
                                    key={u.id}
                                    type='button'
                                    disabled={!affordable}
                                    onClick={() => onBuy(u.id, u.alignment)}
                                    className={cn(
                                        'group flex w-full flex-col gap-1.5 py-3.5 text-left transition-opacity',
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
                                        {u.relationsDelta !== 0 && (
                                            <span className={u.relationsDelta > 0 ? 'text-flare' : 'text-ember'}>
                                                {u.relationsDelta > 0 ? `+${u.relationsDelta} Socialism` : `+${Math.abs(u.relationsDelta)} Barbarism`}
                                            </span>
                                        )}
                                        {u.stabilityPerSec !== 0 && !state.filterCleared && (
                                            <span className={u.stabilityPerSec > 0 ? 'text-flare/90' : 'text-ember'}>
                                                {u.stabilityPerSec > 0 ? '+Stability' : '−Biosphere'}
                                            </span>
                                        )}
                                        {u.solidarityCost !== undefined && (
                                            <span className={solidarityLocked ? 'text-ember' : 'text-flare'}>
                                                Requires {u.solidarityCost} Solidarity
                                            </span>
                                        )}
                                    </div>
                                </button>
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
                        </div>

                        <UmbraLink
                            href='/'
                            className='label-caps text-[0.6rem] text-muted-foreground hover:text-flare transition-colors'
                        >
                            Theory &amp; Chart ↗
                        </UmbraLink>
                    </div>
                </aside>
            </div>

            {/* =========================================================
                DIALECTICAL CRISIS MODAL
               ========================================================= */}
            {activeCrisis && !endingDef && (
                <div
                    data-game-ui='true'
                    role='dialog'
                    aria-modal='true'
                    aria-label={activeCrisis.title}
                    className='fixed inset-0 z-50 flex items-center justify-center bg-void/80 p-4 backdrop-blur-md'
                >
                    <div className='w-full max-w-lg border border-flare/60 bg-void/95 p-7 md:p-9'>
                        <p className='label-caps text-[0.62rem] text-flare'>
                            Historical Juncture · {activeCrisis.yearLabel}
                        </p>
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
                                        onClick={() => onResolveCrisis(idx)}
                                        className={cn(
                                            'flex w-full flex-col gap-1 border p-4 text-left transition-colors',
                                            isSoc
                                                ? 'border-flare/45 hover:border-flare hover:bg-flare/10'
                                                : 'border-ember/45 hover:border-ember hover:bg-ember/10'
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

            {/* =========================================================
                ENDING SCREEN (4 ENDINGS)
               ========================================================= */}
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

                        <img
                            src={`/images/endings/${endingDef.id}.png`}
                            alt={endingDef.title}
                            className='mt-4 aspect-video w-full border border-border/60 object-cover'
                        />

                        <p className='mt-4 text-sm leading-relaxed text-foreground/85'>
                            {endingDef.epitaph}
                        </p>

                        <blockquote className='mt-5 border-l border-flare/50 pl-4 font-serif italic text-base text-foreground/80'>
                            {endingDef.quote}
                        </blockquote>

                        {/* Recorded Trajectory Mini-Chart */}
                        <div className='mt-6 border border-border/60 bg-void/70 p-4'>
                            <div className='mb-2 flex items-center justify-between font-mono text-[0.62rem] text-muted-foreground'>
                                <span>Recorded Kardashev Trajectory</span>
                                <span>
                                    Final K = {stats.kardashev.toFixed(3)} · {formatDuration(state.elapsedSec)}
                                </span>
                            </div>
                            <EndingTrajectoryChart history={state.history} relations={state.relations} />
                        </div>

                        <div className='mt-6 flex flex-wrap items-center gap-3'>
                            <button
                                type='button'
                                onClick={() => commitState(createInitialState(), true)}
                                className='label-caps border border-flare bg-flare/15 px-5 py-2.5 text-[0.65rem] text-flare transition-colors hover:bg-flare/25'
                            >
                                Begin New History
                            </button>

                            {endingDef.id !== 'great-filter-collapse' && (
                                <button
                                    type='button'
                                    onClick={() => commitState(dismissEnding(stateRef.current), true)}
                                    className='label-caps border border-border px-5 py-2.5 text-[0.65rem] text-muted-foreground transition-colors hover:border-foreground/50 hover:text-foreground'
                                >
                                    Inspect Cosmos
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* =========================================================
                LOCALHOST-ONLY DEBUG DOCK
               ========================================================= */}
            {isLocalhost && (
                <div
                    data-game-ui='true'
                    className='fixed bottom-3 left-1/2 z-40 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center gap-1 border border-border/70 bg-void/90 px-2 py-1.5 font-mono text-[0.6rem] text-foreground/80 backdrop-blur-md'
                >
                    <button
                        type='button'
                        onClick={() => setDebugOpen(v => !v)}
                        className='border border-flare/50 px-1.5 py-0.5 text-flare hover:bg-flare/15'
                    >
                        {debugOpen ? 'DBG ×' : 'DBG'}
                    </button>
                    {debugOpen && (
                        <>
                            <button type='button' onClick={() => debugJump('earth', 0.0, 0, 0)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>E1 (0.00)</button>
                            <button type='button' onClick={() => debugJump('earth', 0.20, 200, 10)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>E2 (0.20)</button>
                            <button type='button' onClick={() => debugJump('earth', 0.48, 800, 20)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>E3 (0.48)</button>
                            <button type='button' onClick={() => debugJump('earth', 0.732, 3000, 35)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>E4 (0.73)</button>
                            <button type='button' onClick={() => debugJump('moon', 0.905, 80000, 90)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>Moon (0.90)</button>
                            <button type='button' onClick={() => debugJump('mars', 1.01, 2000000, 180)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>Mars (1.00)</button>
                            <button type='button' onClick={() => debugJump('sun', 1.41, 80000000, 360)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>Sun (1.40)</button>
                            <button type='button' onClick={() => debugJump('blackhole', 2.21, 5000000000, 750)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>Sgr A* (2.20)</button>
                            <button type='button' onClick={() => debugJump('blackhole', 3.005, 50000000000, 900)} className='border border-border/60 px-1.5 py-0.5 hover:border-flare/60 hover:text-flare'>End (3.00)</button>
                            <button type='button' onClick={debugAddSurplus} className='border border-flare/40 px-1.5 py-0.5 text-flare hover:bg-flare/15'>+ES</button>
                            <button type='button' onClick={debugToggleStability} className='border border-ember/40 px-1.5 py-0.5 text-ember hover:bg-ember/15'>
                                Stab {state.stability <= 40 ? '100%' : '30%'}
                            </button>
                        </>
                    )}
                </div>
            )}
        </main>
    )
}

const EndingTrajectoryChart: FC<{
    history: GameState['history']
    relations: number
}> = ({ history, relations }): ReactNode => {
    const w = 520
    const h = 110
    const maxSec = Math.max(1, history[history.length - 1]?.elapsedSec ?? 1)
    const minK = 0
    const maxK = Math.max(3.05, history[history.length - 1]?.k ?? 1)

    const points = history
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
