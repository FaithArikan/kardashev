import type {
    ClickResult,
    DerivedStats,
    DispatchEntry,
    DispatchTone,
    GameState,
    StageId,
    UpgradeDef
} from '@/lib/game/types'

import { powerToKardashev } from '@/lib/kardashev'
import { CRISES, STAGE_ORDER, STAGES, UPGRADES } from '@/lib/game/content'

export const GAME_STATE_VERSION = 2
export const GAME_START_POWER_WATTS = 1e6
export const STORAGE_KEY = 'umbra:kardashev-game:v1'
export const STRIKE_DURATION_SEC = 12
export const STRIKE_COOLDOWN_SEC = 45
const HISTORY_SAMPLE_INTERVAL_SEC = 15
const MAX_DISPATCHES = 40

const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value))

export const getUpgradeById = (id: string): UpgradeDef | undefined =>
    UPGRADES.find(u => u.id === id)

export const getUpgradeCost = (upgrade: UpgradeDef, ownedCount: number): number =>
    Math.round(upgrade.baseCost * Math.pow(upgrade.costGrowth, ownedCount))

export const getIdeologyLabel = (relations: number): string => {
    if (relations >= 55) return 'Universal Commons'
    if (relations >= 20) return 'Socialist Transition'
    if (relations > -20) return 'Contested Dialectic'
    if (relations > -55) return 'Extractive Capital'

    return 'Cosmic Barbarism'
}

export const estimateYearFromK = (k: number): number => {
    if (k < 0.40) return Math.round(1500 + (k / 0.40) * 260)
    if (k < 0.58) return Math.round(1760 + ((k - 0.40) / 0.18) * 140)
    if (k < 0.732) return Math.round(1900 + ((k - 0.58) / 0.152) * 126)
    if (k < 1.0) return Math.round(2026 + (k - 0.732) * 260)
    if (k < 1.5) return Math.round(2096 + (k - 1.0) * 650)
    if (k < 2.2) return Math.round(2421 + (k - 1.5) * 1400)

    return Math.round(3400 + (k - 2.2) * 55000)
}

export const createInitialState = (): GameState => ({
    version: GAME_STATE_VERSION,
    activeStage: 'earth',
    viewedStage: 'earth',
    unlockedStages: ['earth'],
    powerWatts: GAME_START_POWER_WATTS,
    energySurplus: 0,
    totalSurplusEarned: 0,
    solidarity: 0,
    stability: 100,
    filterCleared: false,
    relations: 0,
    owned: {},
    clickCount: 0,
    elapsedSec: 0,
    strikeRemainingSec: 0,
    strikeCooldownSec: 0,
    powerMultiplier: 1,
    activeCrisisId: null,
    resolvedCrises: [],
    dispatches: [
        {
            id: 'init-k0',
            year: 1500,
            text: 'K = 0.000 · 1.00 MW. Fire, water, and wind — before fossil capital or planetary commons, history stands open.',
            tone: 'neutral'
        }
    ],
    history: [
        {
            elapsedSec: 0,
            k: powerToKardashev(GAME_START_POWER_WATTS),
            relations: 0,
            stability: 100
        }
    ],
    lastHistorySampleSec: 0,
    ending: null,
    endingDismissed: false
})

export const getDerivedStats = (state: GameState): DerivedStats => {
    const kardashev = powerToKardashev(Math.max(1, state.powerWatts))
    const stageDef = STAGES[state.activeStage]
    const solidarityMultiplier = 1 + Math.min(1.6, state.solidarity * 0.0028)
    const isStrike = state.strikeRemainingSec > 0

    let basePowerPerSec = 0
    let baseSurplusPerSec = 0
    let clickSurplusBonus = 0
    let clickPowerBonus = 0
    let solidarityPerSec = isStrike ? 0.85 : 0
    let stabilityPerSec = isStrike ? 0.14 : 0

    const structureCountsByStage: Record<StageId, number> = {
        earth: 0,
        moon: 0,
        mars: 0,
        sun: 0,
        blackhole: 0
    }

    for (const upgrade of UPGRADES) {
        const count = state.owned[upgrade.id] ?? 0

        if (count <= 0) continue

        structureCountsByStage[upgrade.stage] += count
        basePowerPerSec += upgrade.powerPerSec * count
        baseSurplusPerSec += upgrade.surplusPerSec * count
        clickSurplusBonus += upgrade.clickSurplusBonus * count
        clickPowerBonus += upgrade.clickPowerBonus * count
        solidarityPerSec += upgrade.solidarityPerSec * count
        stabilityPerSec += upgrade.stabilityPerSec * count
    }

    // Dialectical automation rule:
    // Capital-dominated systems squeeze slightly higher short-term surplus at the cost of biosphere drain;
    // Commons-dominated systems unlock solidarity synergy and gentle ecological recovery.
    const relationFactor = state.relations >= 0
        ? solidarityMultiplier
        : 1 + Math.min(0.55, (-state.relations / 100) * 0.55)

    const powerPerSec = basePowerPerSec * state.powerMultiplier * relationFactor
    const surplusPerSec = baseSurplusPerSec * (
        state.relations >= 0
            ? 1 + Math.min(0.55, state.solidarity * 0.0012)
            : 1 + Math.min(0.35, (-state.relations / 100) * 0.35)
    )

    const capitalRentRate = !isStrike && state.relations < -15
        ? clamp(((-state.relations - 15) / 85) * 0.38, 0, 0.38)
        : 0

    const clickSurplus = (stageDef.baseClickSurplus + clickSurplusBonus) * (state.relations >= 0 ? 1 + Math.min(0.35, state.solidarity * 0.0008) : 1)
    const clickPower = (stageDef.baseClickPower + clickPowerBonus) * state.powerMultiplier * relationFactor

    // Passive ecological pressure during the Great Filter window (Earth / Moon / Mars)
    if (!state.filterCleared && state.relations < -15) {
        stabilityPerSec -= ((-state.relations - 15) / 85) * 0.004
    }
    else if (state.filterCleared) {
        stabilityPerSec = Math.max(0, stabilityPerSec)
    }

    const nextStage = stageDef.nextStage ? STAGES[stageDef.nextStage] : null
    const canAscend = Boolean(
        nextStage &&
        kardashev >= stageDef.targetK &&
        state.energySurplus >= stageDef.ascensionCost
    )

    const span = Math.max(0.001, stageDef.targetK - stageDef.startK)
    const stageProgress = clamp((kardashev - stageDef.startK) / span, 0, 1)

    return {
        kardashev,
        powerPerSec,
        surplusPerSec,
        clickSurplus,
        clickPower,
        solidarityPerSec,
        stabilityPerSec,
        capitalRentRate,
        solidarityMultiplier,
        ideologyLabel: getIdeologyLabel(state.relations),
        canAscend,
        nextStage,
        ascensionCost: stageDef.ascensionCost,
        targetK: stageDef.targetK,
        stageProgress,
        structureCountsByStage
    }
}

const appendDispatch = (
    dispatches: Array<DispatchEntry>,
    k: number,
    text: string,
    tone: DispatchTone
): Array<DispatchEntry> => {
    const entry: DispatchEntry = {
        id: `${Math.round(k * 10000)}-${dispatches.length + 1}`,
        year: estimateYearFromK(k),
        text,
        tone
    }

    return [entry, ...dispatches].slice(0, MAX_DISPATCHES)
}

export const clickCelestial = (state: GameState): ClickResult => {
    if (state.ending && !state.endingDismissed) {
        return { state, gainedSurplus: 0, siphonedByCapital: 0, gainedPower: 0 }
    }

    const stats = getDerivedStats(state)
    const rawSurplus = stats.clickSurplus
    const siphonedByCapital = rawSurplus * stats.capitalRentRate
    const gainedSurplus = Math.max(0.1, rawSurplus - siphonedByCapital)
    const gainedPower = stats.clickPower

    const nextState: GameState = {
        ...state,
        energySurplus: state.energySurplus + gainedSurplus,
        totalSurplusEarned: state.totalSurplusEarned + gainedSurplus,
        powerWatts: state.powerWatts + gainedPower,
        clickCount: state.clickCount + 1
    }

    return {
        state: checkEndings(nextState),
        gainedSurplus,
        siphonedByCapital,
        gainedPower
    }
}

export const canBuyUpgrade = (state: GameState, upgradeId: string): boolean => {
    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade) return false
    if (!state.unlockedStages.includes(upgrade.stage)) return false

    const ownedCount = state.owned[upgradeId] ?? 0

    if (upgrade.maxOwned !== undefined && ownedCount >= upgrade.maxOwned) return false
    if (upgrade.minK !== undefined && powerToKardashev(Math.max(1, state.powerWatts)) < upgrade.minK) return false
    if (upgrade.requiresUpgradeId && (state.owned[upgrade.requiresUpgradeId] ?? 0) <= 0) return false
    if (upgrade.solidarityCost !== undefined && state.solidarity < upgrade.solidarityCost) return false

    const cost = getUpgradeCost(upgrade, ownedCount)

    return state.energySurplus >= cost
}

export const buyUpgrade = (state: GameState, upgradeId: string): GameState => {
    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || !canBuyUpgrade(state, upgradeId)) return state

    const ownedCount = state.owned[upgradeId] ?? 0
    const cost = getUpgradeCost(upgrade, ownedCount)
    const nextRelations = clamp(state.relations + upgrade.relationsDelta, -100, 100)
    const nextSolidarity = upgrade.solidarityCost
        ? Math.max(0, state.solidarity - upgrade.solidarityCost * 0.25)
        : state.solidarity

    const k = powerToKardashev(state.powerWatts)
    let filterCleared = state.filterCleared
    let dispatches = state.dispatches

    if (
        !filterCleared &&
        upgrade.clearsFilterAtRelations !== undefined &&
        nextRelations >= upgrade.clearsFilterAtRelations
    ) {
        filterCleared = true
        dispatches = appendDispatch(
            dispatches,
            k,
            'Federated Martian Councils secure planetary solidarity — the Great Filter is permanently overcome.',
            'socialism'
        )
    }
    else if (ownedCount === 0) {
        const tone: DispatchTone = upgrade.alignment === 'socialism'
            ? 'socialism'
            : upgrade.alignment === 'barbarism'
                ? 'barbarism'
                : 'neutral'
        dispatches = appendDispatch(dispatches, k, `${upgrade.name} commissioned: ${upgrade.flavor}`, tone)
    }

    return {
        ...state,
        energySurplus: state.energySurplus - cost,
        solidarity: nextSolidarity,
        relations: nextRelations,
        filterCleared,
        owned: {
            ...state.owned,
            [upgradeId]: ownedCount + 1
        },
        dispatches
    }
}

export const triggerGeneralStrike = (state: GameState): GameState => {
    if (state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0) return state
    if (state.ending && !state.endingDismissed) return state

    const k = powerToKardashev(state.powerWatts)

    return {
        ...state,
        strikeRemainingSec: STRIKE_DURATION_SEC,
        strikeCooldownSec: STRIKE_COOLDOWN_SEC,
        relations: clamp(state.relations + 4, -100, 100),
        solidarity: state.solidarity + 6,
        dispatches: appendDispatch(
            state.dispatches,
            k,
            'General Strike declared: Capital extraction halted across all orbital relays.',
            'socialism'
        )
    }
}

export const resolveCrisis = (state: GameState, choiceIndex: number): GameState => {
    if (!state.activeCrisisId) return state

    const crisis = CRISES.find(c => c.id === state.activeCrisisId)

    if (!crisis) return { ...state, activeCrisisId: null }

    const choice = crisis.choices[choiceIndex]

    if (!choice) return state

    const k = powerToKardashev(state.powerWatts)
    const nextRelations = clamp(state.relations + choice.relationsDelta, -100, 100)
    const nextStability = state.filterCleared
        ? state.stability
        : clamp(state.stability + choice.stabilityDelta, 0, 100)
    const nextSolidarity = Math.max(0, state.solidarity + choice.solidarityDelta)

    const tone: DispatchTone = choice.alignment === 'socialism'
        ? 'socialism'
        : choice.alignment === 'barbarism'
            ? 'barbarism'
            : 'neutral'

    const nextState: GameState = {
        ...state,
        relations: nextRelations,
        stability: nextStability,
        solidarity: nextSolidarity,
        energySurplus: state.energySurplus + choice.surplusBonus,
        totalSurplusEarned: state.totalSurplusEarned + choice.surplusBonus,
        powerMultiplier: Math.max(0.5, state.powerMultiplier + choice.powerMultiplierDelta),
        activeCrisisId: null,
        resolvedCrises: [...state.resolvedCrises, crisis.id],
        dispatches: appendDispatch(state.dispatches, k, choice.dispatchText, tone)
    }

    return checkEndings(nextState)
}

export const ascendStage = (state: GameState): GameState => {
    const stats = getDerivedStats(state)

    if (!stats.canAscend || !stats.nextStage) return state

    const targetStage = stats.nextStage
    const nextUnlocked = state.unlockedStages.includes(targetStage.id)
        ? state.unlockedStages
        : [...state.unlockedStages, targetStage.id]

    const clearsFilter = targetStage.id === 'sun' || targetStage.id === 'blackhole'
    const nextFilterCleared = state.filterCleared || clearsFilter
    const nextStability = nextFilterCleared ? Math.max(state.stability, 85) : state.stability

    const dispatches = appendDispatch(
        state.dispatches,
        stats.kardashev,
        `Ascension achieved: ${STAGES[state.activeStage].nextProjectName} — Camera locked onto ${targetStage.name}.`,
        'neutral'
    )

    return {
        ...state,
        activeStage: targetStage.id,
        viewedStage: targetStage.id,
        unlockedStages: nextUnlocked,
        energySurplus: Math.max(0, state.energySurplus - stats.ascensionCost),
        filterCleared: nextFilterCleared,
        stability: nextStability,
        dispatches
    }
}

export const setViewedStage = (state: GameState, stageId: StageId): GameState => {
    if (!state.unlockedStages.includes(stageId)) return state

    return {
        ...state,
        viewedStage: stageId
    }
}

export const dismissEnding = (state: GameState): GameState => ({
    ...state,
    endingDismissed: true
})

const checkEndings = (state: GameState): GameState => {
    if (state.ending) return state

    const k = powerToKardashev(Math.max(1, state.powerWatts))

    if (!state.filterCleared && state.stability <= 0) {
        return {
            ...state,
            stability: 0,
            ending: 'great-filter-collapse',
            dispatches: appendDispatch(
                state.dispatches,
                k,
                'Biosphere collapse at the Great Filter. Barbarism claimed the future.',
                'warning'
            )
        }
    }

    if (k >= 3.0) {
        const ending = state.relations >= 25
            ? 'universal-commons'
            : state.relations <= -25
                ? 'singularity-of-capital'
                : 'unfinished-dialectic'

        return {
            ...state,
            ending,
            dispatches: appendDispatch(
                state.dispatches,
                k,
                `Type III threshold reached (K = ${k.toFixed(3)}). Galactic synthesis complete.`,
                ending === 'universal-commons' ? 'socialism' : ending === 'singularity-of-capital' ? 'barbarism' : 'neutral'
            )
        }
    }

    return state
}

export const tickGame = (state: GameState, dtSec: number): GameState => {
    if (dtSec <= 0) return state
    if (state.activeCrisisId !== null) return state
    if (state.ending !== null && !state.endingDismissed) return state

    const dt = Math.min(5, dtSec)
    const stats = getDerivedStats(state)

    const nextPowerWatts = state.powerWatts + stats.powerPerSec * dt
    const gainedSurplus = stats.surplusPerSec * dt
    const nextSurplus = state.energySurplus + gainedSurplus
    const nextSolidarity = Math.max(0, state.solidarity + stats.solidarityPerSec * dt)
    const nextStability = state.filterCleared
        ? state.stability
        : clamp(state.stability + stats.stabilityPerSec * dt, 0, 100)

    const nextElapsed = state.elapsedSec + dt
    const nextStrikeRem = Math.max(0, state.strikeRemainingSec - dt)
    const nextStrikeCd = Math.max(0, state.strikeCooldownSec - dt)

    const nextK = powerToKardashev(Math.max(1, nextPowerWatts))

    let activeCrisisId: string | null = state.activeCrisisId

    if (!state.ending) {
        const nextCrisis = CRISES.find(c =>
            nextK >= c.triggerK &&
            !state.resolvedCrises.includes(c.id) &&
            STAGE_ORDER.indexOf(state.activeStage) >= STAGE_ORDER.indexOf(c.stage)
        )

        if (nextCrisis) {
            activeCrisisId = nextCrisis.id
        }
    }

    let history = state.history
    let lastHistorySampleSec = state.lastHistorySampleSec

    if (nextElapsed - lastHistorySampleSec >= HISTORY_SAMPLE_INTERVAL_SEC) {
        lastHistorySampleSec = nextElapsed
        history = [
            ...history,
            {
                elapsedSec: nextElapsed,
                k: nextK,
                relations: state.relations,
                stability: nextStability
            }
        ]
    }

    const nextState: GameState = {
        ...state,
        powerWatts: nextPowerWatts,
        energySurplus: nextSurplus,
        totalSurplusEarned: state.totalSurplusEarned + gainedSurplus,
        solidarity: nextSolidarity,
        stability: nextStability,
        elapsedSec: nextElapsed,
        strikeRemainingSec: nextStrikeRem,
        strikeCooldownSec: nextStrikeCd,
        activeCrisisId,
        history,
        lastHistorySampleSec
    }

    return checkEndings(nextState)
}

export const formatPower = (watts: number): string => {
    if (!Number.isFinite(watts) || watts <= 0) return '0 W'

    if (watts < 1e3) return `${watts.toFixed(0)} W`
    if (watts < 1e6) return `${(watts / 1e3).toFixed(2)} kW`
    if (watts < 1e9) return `${(watts / 1e6).toFixed(2)} MW`
    if (watts < 1e12) return `${(watts / 1e9).toFixed(2)} GW`
    if (watts < 1e15) return `${(watts / 1e12).toFixed(2)} TW`
    if (watts < 1e18) return `${(watts / 1e15).toFixed(2)} PW`
    if (watts < 1e21) return `${(watts / 1e18).toFixed(2)} EW`
    if (watts < 1e24) return `${(watts / 1e21).toFixed(2)} ZW`
    if (watts < 1e27) return `${(watts / 1e24).toFixed(2)} YW`

    const exp = Math.floor(Math.log10(watts))
    const mantissa = watts / Math.pow(10, exp)

    return `${mantissa.toFixed(2)}×10^${exp} W`
}

export const formatSurplus = (value: number): string => {
    if (!Number.isFinite(value) || value <= 0) return '0'
    if (value < 1000) return value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString('en-US')
    if (value < 1e6) return `${(value / 1e3).toFixed(2)}K`
    if (value < 1e9) return `${(value / 1e6).toFixed(2)}M`
    if (value < 1e12) return `${(value / 1e9).toFixed(2)}B`

    return `${(value / 1e12).toFixed(2)}T`
}

export const formatDuration = (seconds: number): string => {
    const total = Math.max(0, Math.floor(seconds))
    const mins = Math.floor(total / 60)
    const secs = total % 60

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export const serializeState = (state: GameState): string => JSON.stringify(state)

export const deserializeState = (raw: string | null): GameState | null => {
    if (!raw) return null

    try {
        const parsed = JSON.parse(raw) as Partial<GameState>

        if (!parsed || parsed.version !== GAME_STATE_VERSION) return null
        if (!parsed.activeStage || !STAGES[parsed.activeStage]) return null
        if (typeof parsed.powerWatts !== 'number' || !Number.isFinite(parsed.powerWatts)) return null

        const base = createInitialState()

        return {
            ...base,
            ...parsed,
            viewedStage: parsed.viewedStage && STAGES[parsed.viewedStage] ? parsed.viewedStage : parsed.activeStage,
            unlockedStages: Array.isArray(parsed.unlockedStages) && parsed.unlockedStages.length > 0
                ? parsed.unlockedStages.filter(s => Boolean(STAGES[s]))
                : ['earth'],
            owned: parsed.owned && typeof parsed.owned === 'object' ? parsed.owned : {},
            resolvedCrises: Array.isArray(parsed.resolvedCrises) ? parsed.resolvedCrises : [],
            dispatches: Array.isArray(parsed.dispatches) && parsed.dispatches.length > 0 ? parsed.dispatches : base.dispatches,
            history: Array.isArray(parsed.history) && parsed.history.length > 0 ? parsed.history : base.history
        }
    }
    catch {
        return null
    }
}
