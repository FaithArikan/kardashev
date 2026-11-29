export type StageId = 'earth' | 'moon' | 'mars' | 'sun' | 'blackhole'

export type Alignment = 'neutral' | 'socialism' | 'barbarism'

export type EndingId =
    | 'universal-commons'
    | 'singularity-of-capital'
    | 'unfinished-dialectic'
    | 'great-filter-collapse'

export type DispatchTone = 'neutral' | 'socialism' | 'barbarism' | 'warning'

export interface StageDef {
    id: StageId
    order: number
    roman: string
    name: string
    subtitle: string
    epigraph: string
    clickVerb: string
    startK: number
    targetK: number
    ascensionCost: number
    nextStage: StageId | null
    nextProjectName: string | null
    baseClickSurplus: number
    baseClickPower: number
    cameraDistance: number
}

export interface UpgradeDef {
    id: string
    stage: StageId
    alignment: Alignment
    name: string
    subtitle: string
    flavor: string
    baseCost: number
    costGrowth: number
    powerPerSec: number
    surplusPerSec: number
    clickSurplusBonus: number
    clickPowerBonus: number
    solidarityPerSec: number
    stabilityPerSec: number
    relationsDelta: number
    solidarityCost?: number
    minK?: number
    maxOwned?: number
    requiresUpgradeId?: string
    clearsFilterAtRelations?: number
    visualGroup: string
}

export interface CrisisChoice {
    id: string
    label: string
    alignment: Alignment
    summary: string
    relationsDelta: number
    stabilityDelta: number
    solidarityDelta: number
    surplusBonus: number
    powerMultiplierDelta: number
    dispatchText: string
}

export interface CrisisDef {
    id: string
    triggerK: number
    stage: StageId
    title: string
    yearLabel: string
    prompt: string
    choices: Array<CrisisChoice>
}

export interface EndingDef {
    id: EndingId
    badge: string
    title: string
    subtitle: string
    epitaph: string
    quote: string
}

export interface EndingArchiveRecord {
    id: EndingId
    unlockedAt: number
    bestElapsedSec: number
    finalK: number
    runs: number
}

export type EndingArchive = Partial<Record<EndingId, EndingArchiveRecord>>

export interface DispatchEntry {
    id: string
    year: number
    text: string
    tone: DispatchTone
}

export interface NewsDispatchDef {
    id: string
    stage: StageId
    triggerK: number
    maxK?: number
    minRelations?: number
    maxRelations?: number
    maxStability?: number
    tone: DispatchTone
    text: string
}

export interface HistoryPoint {
    elapsedSec: number
    k: number
    relations: number
    stability: number
}

export interface GameState {
    version: number
    activeStage: StageId
    viewedStage: StageId
    unlockedStages: Array<StageId>
    powerWatts: number
    energySurplus: number
    totalSurplusEarned: number
    totalRentSiphoned: number
    peakSolidarity: number
    lowestStability: number
    expropriations: number
    privatizations: number
    solidarity: number
    stability: number
    filterCleared: boolean
    relations: number
    owned: Record<string, number>
    clickCount: number
    elapsedSec: number
    strikeRemainingSec: number
    strikeCooldownSec: number
    overdriveRemainingSec: number
    overdriveCooldownSec: number
    powerMultiplier: number
    activeCrisisId: string | null
    resolvedCrises: Array<string>
    seenDispatches: Array<string>
    dispatches: Array<DispatchEntry>
    history: Array<HistoryPoint>
    lastHistorySampleSec: number
    ending: EndingId | null
    endingDismissed: boolean
}

export interface DerivedStats {
    kardashev: number
    powerPerSec: number
    surplusPerSec: number
    clickSurplus: number
    clickPower: number
    solidarityPerSec: number
    stabilityPerSec: number
    collapseEtaSec: number | null
    capitalRentRate: number
    capitalFlightRate: number
    classFrictionRate: number
    imperialOverstretchRate: number
    coordinationLagRate: number
    coordinationTargetSolidarity: number
    solidarityMultiplier: number
    ideologyLabel: string
    canAscend: boolean
    nextStage: StageDef | null
    ascensionCost: number
    targetK: number
    stageProgress: number
    structureCountsByStage: Record<StageId, number>
}

export interface ClickResult {
    state: GameState
    gainedSurplus: number
    siphonedByCapital: number
    gainedPower: number
}
