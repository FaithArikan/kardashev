import type {
    ClickResult,
    DerivedStats,
    DispatchEntry,
    DispatchTone,
    EndingArchive,
    EndingId,
    GameState,
    StageId,
    UpgradeDef
} from '@/lib/game/types'

import { powerToKardashev } from '@/lib/kardashev'
import { CRISES, ENDINGS, NEWS_DISPATCHES, STAGE_ORDER, STAGES, UPGRADES } from '@/lib/game/content'

export const GAME_STATE_VERSION = 2
export const GAME_START_POWER_WATTS = 1e6
export const STORAGE_KEY = 'umbra:kardashev-game:v1'
export const ARCHIVE_STORAGE_KEY = 'umbra:kardashev-archive:v1'
export const STRIKE_DURATION_SEC = 12
export const STRIKE_COOLDOWN_SEC = 45
export const OVERDRIVE_DURATION_SEC = 12
export const OVERDRIVE_COOLDOWN_SEC = 45
const HISTORY_SAMPLE_INTERVAL_SEC = 15
const MAX_DISPATCHES = 60

const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value))

export const getUpgradeById = (id: string): UpgradeDef | undefined =>
    UPGRADES.find(u => u.id === id)

export const getStageGap = (activeStage: StageId, upgradeStage: StageId): number =>
    Math.max(0, STAGE_ORDER.indexOf(activeStage) - STAGE_ORDER.indexOf(upgradeStage))

export const getEffectiveRelationsDelta = (upgrade: UpgradeDef, activeStage: StageId): number =>
    upgrade.stage === activeStage ? upgrade.relationsDelta : 0

export const getEffectiveSolidarityCost = (state: GameState, upgrade: UpgradeDef): number => {
    const base = upgrade.solidarityCost ?? 0

    if (upgrade.alignment !== 'socialism') return base

    const stageIdx = STAGE_ORDER.indexOf(upgrade.stage)
    const capitalVeto = state.relations < -15 && state.strikeRemainingSec <= 0
        ? Math.round((16 + stageIdx * 32) * clamp((-state.relations - 15) / 85, 0.35, 1))
        : 0

    return base + capitalVeto
}

export const getUpgradeCost = (upgrade: UpgradeDef, ownedCount: number): number =>
    Math.round(upgrade.baseCost * Math.pow(upgrade.costGrowth, ownedCount))

export const getExpropriateCost = (upgrade: UpgradeDef): number =>
    Math.max(5, Math.round(upgrade.baseCost * 0.5))

export const getPrivatizeRefund = (upgrade: UpgradeDef): number =>
    Math.max(5, Math.round(upgrade.baseCost * 0.45))

export const getIdeologyLabel = (relations: number): string => {
    if (relations >= 55) return 'Universal Commons'
    if (relations >= 20) return 'Socialist Transition'
    if (relations > -20) return 'Contested Dialectic'
    if (relations > -55) return 'Extractive Capital'

    return 'Cosmic Barbarism'
}

export const estimateYearFromK = (k: number): number => {
    const safeK = Math.max(0, k)
    if (safeK < 0.40) return Math.round(1500 + (safeK / 0.40) * 260)
    if (safeK < 0.58) return Math.round(1760 + ((safeK - 0.40) / 0.18) * 140)
    if (safeK < 0.732) return Math.round(1900 + ((safeK - 0.58) / 0.152) * 126)
    if (safeK < 1.0) return Math.round(2026 + (safeK - 0.732) * 260)
    if (safeK < 1.5) return Math.round(2096 + (safeK - 1.0) * 650)
    if (safeK < 2.2) return Math.round(2421 + (safeK - 1.5) * 1400)

    return Math.round(3400 + (safeK - 2.2) * 55000)
}

export const createInitialState = (): GameState => ({
    version: GAME_STATE_VERSION,
    activeStage: 'earth',
    viewedStage: 'earth',
    unlockedStages: ['earth'],
    powerWatts: GAME_START_POWER_WATTS,
    energySurplus: 0,
    totalSurplusEarned: 0,
    totalRentSiphoned: 0,
    peakSolidarity: 0,
    lowestStability: 100,
    expropriations: 0,
    privatizations: 0,
    solidarity: 0,
    stability: 100,
    filterCleared: false,
    relations: 0,
    owned: {},
    clickCount: 0,
    elapsedSec: 0,
    strikeRemainingSec: 0,
    strikeCooldownSec: 0,
    overdriveRemainingSec: 0,
    overdriveCooldownSec: 0,
    powerMultiplier: 1,
    activeCrisisId: null,
    resolvedCrises: [],
    seenDispatches: [],
    dispatches: [
        {
            id: 'init-k0',
            year: 1500,
            text: '1.00 MW · K = 0.000. Water, wind, and collective muscle. Before fossil capital or planetary commons, every energy leap begins by hand.',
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
    const kardashev = powerToKardashev(Math.max(GAME_START_POWER_WATTS, state.powerWatts))
    const stageDef = STAGES[state.activeStage]
    const activeStageIdx = STAGE_ORDER.indexOf(state.activeStage)
    const solidarityLog = Math.log10(1 + Math.max(0, state.solidarity) / 80)
    const solidarityMultiplier = 1 + Math.min(1.6, solidarityLog * 0.95)
    const isStrike = state.strikeRemainingSec > 0
    const isOverdrive = state.overdriveRemainingSec > 0

    let basePowerPerSec = 0
    let baseSurplusPerSec = 0
    let clickSurplusBonus = 0
    let clickPowerBonus = 0
    let solidarityPerSec = isStrike
        ? 0.85 * (1 + activeStageIdx * 0.85)
        : isOverdrive
            ? -(0.35 + activeStageIdx * 0.45)
            : 0
    let stabilityPerSec = isStrike ? 0.14 : isOverdrive ? -0.22 : 0
    let socialismStructures = 0
    let barbarismStructures = 0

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

        const stageGap = getStageGap(state.activeStage, upgrade.stage)
        const politicalWeight = stageGap === 0 ? 1 : Math.pow(0.2, stageGap)

        structureCountsByStage[upgrade.stage] += count
        if (upgrade.alignment === 'socialism') socialismStructures += count
        else if (upgrade.alignment === 'barbarism') barbarismStructures += count

        basePowerPerSec += upgrade.powerPerSec * count
        baseSurplusPerSec += upgrade.surplusPerSec * count
        clickSurplusBonus += upgrade.clickSurplusBonus * count
        clickPowerBonus += upgrade.clickPowerBonus * count
        solidarityPerSec += upgrade.solidarityPerSec * count * politicalWeight
        stabilityPerSec += upgrade.stabilityPerSec * count * politicalWeight
    }

    const relationFactor = state.relations >= 0
        ? solidarityMultiplier
        : 1 + Math.min(0.55, (-state.relations / 100) * 0.55)

    const capitalRentRate = !isStrike && state.relations < -15
        ? clamp(((-state.relations - 15) / 85) * 0.38, 0, 0.38)
        : 0

    // Capital flight during transition (+15 to +74) until solidarity consolidates or filter clears
    const capitalFlightRate = !state.filterCleared && !isStrike && state.relations >= 15 && state.relations < 75
        ? clamp((1 - Math.abs(state.relations - 45) / 30) * 0.24 + 0.06, 0.06, 0.30)
        : 0

    // Mixed commons/capital builds incur friction unless paused by a strike
    const minSide = Math.min(socialismStructures, barbarismStructures)
    const maxSide = Math.max(socialismStructures, barbarismStructures)
    const classFrictionRate = !isStrike && minSide >= 2
        ? clamp((minSide / Math.max(1, maxSide)) * clamp((minSide - 1) / 8, 0, 1) * 0.18, 0, 0.18)
        : 0

    // Solidarity organizational entropy & active Capital pushback (halted during General Strike)
    if (!isStrike) {
        solidarityPerSec -= state.solidarity * 0.008
        if (state.relations < -10) {
            solidarityPerSec -= ((-state.relations - 10) / 90) * (0.25 + activeStageIdx * 0.9)
        }
        if (classFrictionRate > 0) {
            solidarityPerSec -= classFrictionRate * (0.35 + activeStageIdx * 1.1)
        }
    }

    // Late-stage penalties (Sun & Sgr A*)
    const isLateStage = state.activeStage === 'sun' || state.activeStage === 'blackhole'
    const imperialOverstretchRate = isLateStage && !isStrike && !isOverdrive && state.relations < -15
        ? clamp(((-state.relations - 15) / 85) * 0.15, 0, 0.15)
        : 0
    const coordinationTargetSolidarity = state.activeStage === 'blackhole'
        ? 1800 + structureCountsByStage.blackhole * 75
        : state.activeStage === 'sun'
            ? 850 + structureCountsByStage.sun * 42
            : 0
    const coordinationLagRate = isLateStage && !isStrike && state.relations >= 15 && coordinationTargetSolidarity > 0 && state.solidarity < coordinationTargetSolidarity
        ? clamp((1 - state.solidarity / coordinationTargetSolidarity) * 0.35, 0, 0.35)
        : 0

    const overdrivePowerFactor = isOverdrive ? 1.45 : 1
    const overdriveSurplusFactor = isOverdrive ? 1.65 : 1
    const overdriveClickFactor = isOverdrive ? 1.35 : 1

    const powerPerSec = basePowerPerSec * state.powerMultiplier * relationFactor * (1 - coordinationLagRate * 0.5) * overdrivePowerFactor
    const surplusPerSec = baseSurplusPerSec * (
        state.relations >= 0
            ? (1 + Math.min(0.55, solidarityLog * 0.33)) * (1 - capitalFlightRate)
            : 1 + Math.min(0.42, (-state.relations / 100) * 0.42)
    ) * (1 - classFrictionRate) * (1 - imperialOverstretchRate) * (1 - coordinationLagRate) * overdriveSurplusFactor

    const clickSurplus = (stageDef.baseClickSurplus + clickSurplusBonus)
        * (state.relations >= 0 ? 1 + Math.min(0.35, solidarityLog * 0.21) : 1)
        * overdriveClickFactor
    const clickPower = (stageDef.baseClickPower + clickPowerBonus) * state.powerMultiplier * relationFactor * overdrivePowerFactor

    // Passive ecological pressure during the Great Filter window (Earth / Moon / Mars)
    if (!state.filterCleared && state.relations < -15) {
        stabilityPerSec -= ((-state.relations - 15) / 85) * 0.0014
    }
    if (!state.filterCleared && classFrictionRate > 0) {
        stabilityPerSec -= classFrictionRate * 0.005
    }
    if (state.filterCleared) {
        stabilityPerSec = Math.max(0, stabilityPerSec)
    }

    const collapseEtaSec = !state.filterCleared && state.stability > 0 && stabilityPerSec < -1e-6
        ? state.stability / -stabilityPerSec
        : null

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
        collapseEtaSec,
        capitalRentRate,
        capitalFlightRate,
        classFrictionRate,
        imperialOverstretchRate,
        coordinationLagRate,
        coordinationTargetSolidarity,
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
    tone: DispatchTone,
    customId?: string
): Array<DispatchEntry> => {
    const entry: DispatchEntry = {
        id: customId ?? `${Math.round(k * 10000)}-${dispatches.length + 1}`,
        year: estimateYearFromK(k),
        text,
        tone
    }

    return [entry, ...dispatches].slice(0, MAX_DISPATCHES)
}

export const clickCelestial = (state: GameState): ClickResult => {
    if (state.activeCrisisId !== null || (state.ending && !state.endingDismissed)) {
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
        totalRentSiphoned: state.totalRentSiphoned + siphonedByCapital,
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
    if (upgrade.minK !== undefined && powerToKardashev(Math.max(GAME_START_POWER_WATTS, state.powerWatts)) < upgrade.minK) return false
    if (upgrade.requiresUpgradeId && (state.owned[upgrade.requiresUpgradeId] ?? 0) <= 0) return false
    const solidarityCost = getEffectiveSolidarityCost(state, upgrade)
    if (solidarityCost > 0 && state.solidarity < solidarityCost) return false

    const cost = getUpgradeCost(upgrade, ownedCount)

    return state.energySurplus >= cost
}

export const buyUpgrade = (state: GameState, upgradeId: string): GameState => {
    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || !canBuyUpgrade(state, upgradeId)) return state

    const ownedCount = state.owned[upgradeId] ?? 0
    const cost = getUpgradeCost(upgrade, ownedCount)
    const effectiveRelDelta = getEffectiveRelationsDelta(upgrade, state.activeStage)
    const nextRelations = clamp(state.relations + effectiveRelDelta, -100, 100)
    const solidarityCost = getEffectiveSolidarityCost(state, upgrade)
    const nextSolidarity = solidarityCost > 0
        ? Math.max(0, state.solidarity - solidarityCost)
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
            'Federated Martian Councils secure planetary solidarity. The Great Filter is behind us.',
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

export const canExpropriateUpgrade = (state: GameState, upgradeId: string): boolean => {
    if (state.activeCrisisId !== null || (state.ending && !state.endingDismissed)) return false

    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || upgrade.alignment !== 'barbarism') return false
    if ((state.owned[upgradeId] ?? 0) <= 0) return false

    return state.energySurplus >= getExpropriateCost(upgrade)
}

export const expropriateUpgrade = (state: GameState, upgradeId: string): GameState => {
    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || !canExpropriateUpgrade(state, upgradeId)) return state

    const count = state.owned[upgradeId] ?? 0
    const cost = getExpropriateCost(upgrade)
    const nextOwned = { ...state.owned }

    if (count <= 1) delete nextOwned[upgradeId]
    else nextOwned[upgradeId] = count - 1

    const effectiveRelDelta = getEffectiveRelationsDelta(upgrade, state.activeStage)
    const relationsShift = effectiveRelDelta !== 0
        ? Math.max(2, Math.round(Math.abs(effectiveRelDelta) * 0.5))
        : 0
    const nextSolidarity = state.solidarity + (effectiveRelDelta !== 0 ? 2 : 0)
    const k = powerToKardashev(Math.max(1, state.powerWatts))

    return {
        ...state,
        energySurplus: state.energySurplus - cost,
        solidarity: nextSolidarity,
        peakSolidarity: Math.max(state.peakSolidarity, nextSolidarity),
        relations: clamp(state.relations + relationsShift, -100, 100),
        expropriations: state.expropriations + 1,
        owned: nextOwned,
        dispatches: appendDispatch(
            state.dispatches,
            k,
            `Expropriated 1× ${upgrade.name} into public stewardship.`,
            'socialism'
        )
    }
}

export const canPrivatizeUpgrade = (state: GameState, upgradeId: string): boolean => {
    if (state.activeCrisisId !== null || (state.ending && !state.endingDismissed)) return false

    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || upgrade.alignment !== 'socialism') return false

    return (state.owned[upgradeId] ?? 0) > 0
}

export const privatizeUpgrade = (state: GameState, upgradeId: string): GameState => {
    const upgrade = getUpgradeById(upgradeId)

    if (!upgrade || !canPrivatizeUpgrade(state, upgradeId)) return state

    const count = state.owned[upgradeId] ?? 0
    const refund = getPrivatizeRefund(upgrade)
    const nextOwned = { ...state.owned }

    if (count <= 1) delete nextOwned[upgradeId]
    else nextOwned[upgradeId] = count - 1

    const effectiveRelDelta = getEffectiveRelationsDelta(upgrade, state.activeStage)
    const relationsShift = effectiveRelDelta !== 0
        ? Math.max(2, Math.round(Math.abs(effectiveRelDelta) * 0.5))
        : 0
    const k = powerToKardashev(Math.max(1, state.powerWatts))

    return {
        ...state,
        energySurplus: state.energySurplus + refund,
        totalSurplusEarned: state.totalSurplusEarned + refund,
        solidarity: Math.max(0, state.solidarity - 3),
        relations: clamp(state.relations - relationsShift, -100, 100),
        privatizations: state.privatizations + 1,
        owned: nextOwned,
        dispatches: appendDispatch(
            state.dispatches,
            k,
            `Privatized 1× ${upgrade.name} for +${formatSurplus(refund)} ES immediate surplus.`,
            'barbarism'
        )
    }
}

export const triggerGeneralStrike = (state: GameState): GameState => {
    if (state.strikeRemainingSec > 0 || state.strikeCooldownSec > 0 || state.overdriveRemainingSec > 0) return state
    if (state.activeCrisisId !== null || (state.ending && !state.endingDismissed)) return state

    const k = powerToKardashev(state.powerWatts)
    const activeStageIdx = STAGE_ORDER.indexOf(state.activeStage)
    const nextSolidarity = state.solidarity + 6 + activeStageIdx * 10

    return {
        ...state,
        strikeRemainingSec: STRIKE_DURATION_SEC,
        strikeCooldownSec: STRIKE_COOLDOWN_SEC,
        relations: clamp(state.relations + 4, -100, 100),
        solidarity: nextSolidarity,
        peakSolidarity: Math.max(state.peakSolidarity, nextSolidarity),
        dispatches: appendDispatch(
            state.dispatches,
            k,
            'General Strike declared: Capital extraction halted across all orbital relays.',
            'socialism'
        )
    }
}

export const triggerOverdrive = (state: GameState): GameState => {
    if (state.overdriveRemainingSec > 0 || state.overdriveCooldownSec > 0 || state.strikeRemainingSec > 0) return state
    if (state.activeCrisisId !== null || (state.ending && !state.endingDismissed)) return state

    const k = powerToKardashev(state.powerWatts)

    return {
        ...state,
        overdriveRemainingSec: OVERDRIVE_DURATION_SEC,
        overdriveCooldownSec: OVERDRIVE_COOLDOWN_SEC,
        relations: clamp(state.relations - 4, -100, 100),
        solidarity: Math.max(0, state.solidarity - 4),
        dispatches: appendDispatch(
            state.dispatches,
            k,
            'Deregulation Overdrive engaged: Output surges while biosphere & solidarity absorb the shock.',
            'barbarism'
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
        lowestStability: Math.min(state.lowestStability, nextStability),
        solidarity: nextSolidarity,
        peakSolidarity: Math.max(state.peakSolidarity, nextSolidarity),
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
        `${STAGES[state.activeStage].nextProjectName} complete. Entering ${targetStage.name} orbit.`,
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
    const nextOverdriveRem = Math.max(0, state.overdriveRemainingSec - dt)
    const nextOverdriveCd = Math.max(0, state.overdriveCooldownSec - dt)

    const nextK = powerToKardashev(Math.max(1, nextPowerWatts))

    let activeCrisisId: string | null = state.activeCrisisId
    let dispatches = state.dispatches
    let seenDispatches = state.seenDispatches

    if (!state.ending) {
        const nextCrisis = CRISES.find(c =>
            nextK >= c.triggerK &&
            !state.resolvedCrises.includes(c.id) &&
            STAGE_ORDER.indexOf(state.activeStage) >= STAGE_ORDER.indexOf(c.stage)
        )

        if (nextCrisis) {
            activeCrisisId = nextCrisis.id
        }

        for (const item of NEWS_DISPATCHES) {
            if (seenDispatches.includes(item.id)) continue
            if (item.stage !== state.activeStage) continue
            if (nextK < item.triggerK) continue
            if (item.maxK !== undefined && nextK > item.maxK) continue
            if (item.minRelations !== undefined && state.relations < item.minRelations) continue
            if (item.maxRelations !== undefined && state.relations > item.maxRelations) continue
            if (item.maxStability !== undefined && nextStability > item.maxStability) continue

            if (seenDispatches === state.seenDispatches) {
                seenDispatches = [...state.seenDispatches]
            }

            seenDispatches.push(item.id)
            dispatches = appendDispatch(dispatches, nextK, item.text, item.tone, item.id)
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
        peakSolidarity: Math.max(state.peakSolidarity, nextSolidarity),
        stability: nextStability,
        lowestStability: Math.min(state.lowestStability, nextStability),
        elapsedSec: nextElapsed,
        strikeRemainingSec: nextStrikeRem,
        strikeCooldownSec: nextStrikeCd,
        overdriveRemainingSec: nextOverdriveRem,
        overdriveCooldownSec: nextOverdriveCd,
        activeCrisisId,
        seenDispatches,
        dispatches,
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
    if (value < 1000) {
        if (value < 10 && Math.abs(value - Math.round(value)) > 1e-6) return value.toFixed(1)

        return Math.round(value).toLocaleString('en-US')
    }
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

export const formatEta = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'
    if (seconds >= 3600) {
        const hrs = Math.floor(seconds / 3600)
        const mins = Math.floor((seconds % 3600) / 60)

        return `${hrs}h ${String(mins).padStart(2, '0')}m`
    }

    return formatDuration(seconds)
}

export const recordEndingInArchive = (
    archive: EndingArchive,
    endingId: EndingId,
    elapsedSec: number,
    finalK: number,
    nowMs = Date.now()
): EndingArchive => {
    const existing = archive[endingId]
    const safeElapsed = Math.max(0, Math.round(elapsedSec))

    return {
        ...archive,
        [endingId]: {
            id: endingId,
            unlockedAt: existing?.unlockedAt ?? nowMs,
            bestElapsedSec: existing ? Math.min(existing.bestElapsedSec, safeElapsed) : safeElapsed,
            finalK: existing ? Math.max(existing.finalK, finalK) : finalK,
            runs: (existing?.runs ?? 0) + 1
        }
    }
}

export const serializeArchive = (archive: EndingArchive): string => JSON.stringify(archive)

export const deserializeArchive = (raw: string | null): EndingArchive => {
    if (!raw) return {}

    try {
        const parsed = JSON.parse(raw) as Record<string, unknown>

        if (!parsed || typeof parsed !== 'object') return {}

        const validIds = Object.keys(ENDINGS) as Array<EndingId>
        const result: EndingArchive = {}

        for (const id of validIds) {
            const entry = parsed[id] as Partial<EndingArchive[EndingId]> | undefined

            if (
                entry &&
                typeof entry === 'object' &&
                typeof entry.unlockedAt === 'number' &&
                typeof entry.bestElapsedSec === 'number' &&
                typeof entry.finalK === 'number'
            ) {
                result[id] = {
                    id,
                    unlockedAt: entry.unlockedAt,
                    bestElapsedSec: Math.max(0, entry.bestElapsedSec),
                    finalK: entry.finalK,
                    runs: typeof entry.runs === 'number' && entry.runs > 0 ? Math.floor(entry.runs) : 1
                }
            }
        }

        return result
    }
    catch {
        return {}
    }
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
            powerWatts: Math.max(GAME_START_POWER_WATTS, parsed.powerWatts),
            viewedStage: parsed.viewedStage && STAGES[parsed.viewedStage] ? parsed.viewedStage : parsed.activeStage,
            unlockedStages: Array.isArray(parsed.unlockedStages) && parsed.unlockedStages.length > 0
                ? parsed.unlockedStages.filter(s => Boolean(STAGES[s]))
                : ['earth'],
            owned: parsed.owned && typeof parsed.owned === 'object' ? parsed.owned : {},
            resolvedCrises: Array.isArray(parsed.resolvedCrises) ? parsed.resolvedCrises : [],
            seenDispatches: Array.isArray(parsed.seenDispatches) ? parsed.seenDispatches : [],
            dispatches: Array.isArray(parsed.dispatches) && parsed.dispatches.length > 0 ? parsed.dispatches : base.dispatches,
            history: Array.isArray(parsed.history) && parsed.history.length > 0 ? parsed.history : base.history
        }
    }
    catch {
        return null
    }
}
