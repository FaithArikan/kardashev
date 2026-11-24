import type { StageId } from '@/lib/game/types'

export interface GameBridgeState {
    active: boolean
    viewedStage: StageId
    relations: number
    stability: number
    clickPulse: number
    structureCounts: Record<StageId, number>
    upgradeCounts: Record<string, number>
    onBodyClick: ((clientX: number, clientY: number) => void) | null
}

const bridge: GameBridgeState = {
    active: false,
    viewedStage: 'earth',
    relations: 0,
    stability: 100,
    clickPulse: 0,
    structureCounts: {
        earth: 0,
        moon: 0,
        mars: 0,
        sun: 0,
        blackhole: 0
    },
    upgradeCounts: {},
    onBodyClick: null
}

export const getGameBridge = (): GameBridgeState => bridge

export const setGameBridgeActive = (active: boolean): void => {
    bridge.active = active
}

export const setGameBridgeState = (
    patch: Partial<Omit<GameBridgeState, 'onBodyClick' | 'clickPulse'>>
): void => {
    if (patch.active !== undefined) bridge.active = patch.active
    if (patch.viewedStage !== undefined) bridge.viewedStage = patch.viewedStage
    if (patch.relations !== undefined) bridge.relations = patch.relations
    if (patch.stability !== undefined) bridge.stability = patch.stability
    if (patch.structureCounts !== undefined) bridge.structureCounts = patch.structureCounts
    if (patch.upgradeCounts !== undefined) bridge.upgradeCounts = patch.upgradeCounts
}

export const triggerGameClickPulse = (): void => {
    bridge.clickPulse = 1
}

export const setGameClickHandler = (
    handler: ((clientX: number, clientY: number) => void) | null
): void => {
    bridge.onBodyClick = handler
}
