import test from 'node:test'
import assert from 'node:assert/strict'

import { kardashevToPower, powerToKardashev } from '@/lib/kardashev'
import { CRISES, STAGES, UPGRADES } from '@/lib/game/content'
import {
    ascendStage,
    buyUpgrade,
    canBuyUpgrade,
    clickCelestial,
    createInitialState,
    deserializeState,
    formatPower,
    formatSurplus,
    getDerivedStats,
    getUpgradeCost,
    resolveCrisis,
    serializeState,
    setViewedStage,
    tickGame,
    triggerGeneralStrike
} from '@/lib/game/engine'

test('Kardashev math & formatting across cosmic scales', () => {
    assert.ok(Math.abs(powerToKardashev(1e6) - 0.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e16) - 1.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e26) - 2.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e36) - 3.0) < 1e-9)
    assert.ok(Math.abs(kardashevToPower(1.0) - 1e16) < 1)

    const init = createInitialState()
    assert.equal(init.powerWatts, 1e6)
    assert.equal(init.stability, 100)
    assert.ok(Math.abs(getDerivedStats(init).kardashev - 0.0) < 1e-9)

    assert.equal(formatPower(500), '500 W')
    assert.equal(formatPower(1.5e4), '15.00 kW')
    assert.equal(formatPower(1e6), '1.00 MW')
    assert.equal(formatPower(4.2e9), '4.20 GW')
    assert.equal(formatPower(2.11e13), '21.10 TW')
    assert.equal(formatPower(1.5e15), '1.50 PW')
    assert.equal(formatPower(3.2e18), '3.20 EW')
    assert.equal(formatPower(4.5e21), '4.50 ZW')
    assert.equal(formatPower(6.0e24), '6.00 YW')
    assert.ok(formatPower(1e36).includes('10^36 W'))

    assert.equal(formatSurplus(500), '500')
    assert.equal(formatSurplus(14000), '14.00K')
    assert.equal(formatSurplus(14000000), '14.00M')
})

test('Click harvesting, Capital rent siphoning, and General Strike', () => {
    let state = createInitialState()
    const baseClick = clickCelestial(state)
    assert.ok(baseClick.gainedSurplus > 0)
    assert.equal(baseClick.siphonedByCapital, 0)
    state = baseClick.state
    assert.equal(state.clickCount, 1)

    // Under Barbarism (relations = -80), Capital siphons rent from manual clicks
    const barbaricState = { ...state, relations: -80 }
    const rentClick = clickCelestial(barbaricState)
    assert.ok(rentClick.siphonedByCapital > 0)
    assert.ok(rentClick.gainedSurplus < getDerivedStats(barbaricState).clickSurplus)

    // General Strike halts rent and sets cooldown
    const struck = triggerGeneralStrike(barbaricState)
    assert.ok(struck.strikeRemainingSec > 0)
    assert.ok(struck.strikeCooldownSec > 0)
    const strikeClick = clickCelestial(struck)
    assert.equal(strikeClick.siphonedByCapital, 0)

    // Cannot trigger strike again while active/on cooldown
    assert.equal(triggerGeneralStrike(struck), struck)
})

test('Upgrade cost scaling, minK gating, Solidarity lock, and Biosphere Stability clamping', () => {
    let state = createInitialState()
    const watermills = UPGRADES.find(u => u.id === 'earth-watermills')!
    assert.equal(getUpgradeCost(watermills, 0), watermills.baseCost)
    assert.ok(getUpgradeCost(watermills, 3) > getUpgradeCost(watermills, 2))

    // Insufficient surplus rejects purchase
    assert.equal(canBuyUpgrade(state, watermills.id), false)
    assert.equal(buyUpgrade(state, watermills.id), state)

    // Give surplus and buy Era 1 upgrade at K = 0
    state = { ...state, energySurplus: 100 }
    state = buyUpgrade(state, watermills.id)
    assert.equal(state.owned[watermills.id], 1)
    assert.ok(state.energySurplus < 100)

    // Era 4 upgrade is locked by minK at K = 0 even with surplus & solidarity
    const demGrid = UPGRADES.find(u => u.id === 'earth-democratic-grid')!
    const richAtK0 = { ...state, energySurplus: 100000, solidarity: 50 }
    assert.equal(canBuyUpgrade(richAtK0, demGrid.id), false)

    // Solidarity-gated upgrade cannot be bought without enough solidarity even after minK
    const richNoSolidarity = { ...state, powerWatts: kardashevToPower(0.75), energySurplus: 100000, solidarity: 0 }
    assert.equal(canBuyUpgrade(richNoSolidarity, demGrid.id), false)
    const richWithSolidarity = { ...richNoSolidarity, solidarity: 50 }
    assert.equal(canBuyUpgrade(richWithSolidarity, demGrid.id), true)
})

test('Dialectical crises trigger once, resolve cleanly, and stages unlock sequentially', () => {
    let state = createInitialState()
    // Jump power past first historical crisis (K = 0.28)
    state = { ...state, powerWatts: kardashevToPower(0.29) }
    state = tickGame(state, 1)
    assert.equal(state.activeCrisisId, 'crisis-enclosure-act')

    // Simulation pauses while crisis is active
    const paused = tickGame(state, 5)
    assert.equal(paused.elapsedSec, state.elapsedSec)

    // Resolve with Socialism choice
    state = resolveCrisis(state, 1)
    assert.equal(state.activeCrisisId, null)
    assert.ok(state.resolvedCrises.includes('crisis-enclosure-act'))
    assert.ok(state.relations > 0)

    // Cannot re-trigger the same crisis
    state = tickGame(state, 1)
    assert.equal(state.activeCrisisId, null)

    // Cannot view locked stage or ascend early
    assert.equal(setViewedStage(state, 'mars'), state)
    assert.equal(ascendStage(state), state)

    // Meet Earth -> Moon requirements
    state = {
        ...state,
        powerWatts: kardashevToPower(0.905),
        energySurplus: STAGES.earth.ascensionCost + 100
    }
    state = ascendStage(state)
    assert.equal(state.activeStage, 'moon')
    assert.equal(state.viewedStage, 'moon')
    assert.ok(state.unlockedStages.includes('moon'))
    assert.equal(setViewedStage(state, 'earth').viewedStage, 'earth')
})

function simulatePlaythrough(strategy: 'socialism' | 'barbarism' | 'balanced') {
    let state = createInitialState()
    const stageTimes: Record<string, number> = {}
    let prevStage = state.activeStage
    let stageStartSec = 0

    // Simulate 1.5 clicks/sec in 1-second steps up to 95 minutes max
    const maxSec = 95 * 60
    for (let sec = 0; sec < maxSec; sec++) {
        if (state.ending) break

        // 1.5 clicks/sec (1 click on even sec, 2 clicks on odd sec)
        const clicks = sec % 2 === 0 ? 1 : 2
        for (let c = 0; c < clicks; c++) {
            state = clickCelestial(state).state
        }

        // Use General Strike opportunistically on socialism/balanced paths
        if (strategy !== 'barbarism' && state.strikeCooldownSec <= 0 && state.strikeRemainingSec <= 0) {
            state = triggerGeneralStrike(state)
        }

        // Resolve any active crisis according to strategy
        if (state.activeCrisisId) {
            const crisis = CRISES.find(c => c.id === state.activeCrisisId)!
            let choiceIdx = 0
            if (strategy === 'socialism') {
                choiceIdx = crisis.choices.findIndex(c => c.alignment === 'socialism')
            }
            else if (strategy === 'barbarism') {
                choiceIdx = crisis.choices.findIndex(c => c.alignment === 'barbarism')
            }
            else {
                // Alternate choices to stay near contested dialectic
                choiceIdx = state.resolvedCrises.length % crisis.choices.length
            }
            state = resolveCrisis(state, Math.max(0, choiceIdx))
        }

        // Ascend immediately when ready
        const stats = getDerivedStats(state)
        if (stats.canAscend) {
            stageTimes[prevStage] = state.elapsedSec - stageStartSec
            state = ascendStage(state)
            prevStage = state.activeStage
            stageStartSec = state.elapsedSec
        }

        // Buy best affordable upgrade for active stage & strategy
        const candidates = UPGRADES.filter(u => u.stage === state.activeStage).filter(u => {
            if (strategy === 'socialism') return u.alignment !== 'barbarism'
            if (strategy === 'barbarism') return u.alignment !== 'socialism'
            return true
        })

        // Prefer highest-tier affordable upgrade
        for (let i = candidates.length - 1; i >= 0; i--) {
            const u = candidates[i]
            if (canBuyUpgrade(state, u.id)) {
                // Avoid dropping stability below 20% on barbarism run by buying enclaves/neutral when needed
                if (strategy === 'barbarism' && !state.filterCleared && state.stability < 28 && u.stabilityPerSec < 0) {
                    continue
                }
                state = buyUpgrade(state, u.id)
                break
            }
        }

        state = tickGame(state, 1)
    }

    stageTimes[prevStage] = state.elapsedSec - stageStartSec
    return { state, stageTimes }
}

test('Full ~1-hour Socialism playthrough reaches Universal Commons in 45-75 min', () => {
    const { state, stageTimes } = simulatePlaythrough('socialism')
    const mins = state.elapsedSec / 60
    console.log('[SIM socialism]', { totalMin: mins.toFixed(2), ending: state.ending, relations: state.relations, stageTimes })

    assert.equal(state.ending, 'universal-commons')
    assert.ok(getDerivedStats(state).kardashev >= 3.0)
    assert.ok(mins >= 45 && mins <= 75, `Expected 45-75 min, got ${mins.toFixed(2)} min`)
})

test('Full ~1-hour Barbarism playthrough reaches Singularity of Capital in 45-75 min', () => {
    const { state, stageTimes } = simulatePlaythrough('barbarism')
    const mins = state.elapsedSec / 60
    console.log('[SIM barbarism]', { totalMin: mins.toFixed(2), ending: state.ending, relations: state.relations, stageTimes })

    assert.equal(state.ending, 'singularity-of-capital')
    assert.ok(getDerivedStats(state).kardashev >= 3.0)
    assert.ok(mins >= 45 && mins <= 75, `Expected 45-75 min, got ${mins.toFixed(2)} min`)
})

test('Great Filter Collapse & Unfinished Dialectic endings trigger accurately', () => {
    // 1. Reckless Ecological Collapse
    let collapse = createInitialState()
    collapse = {
        ...collapse,
        relations: -90,
        stability: 0.05,
        owned: { 'earth-shale': 6 }
    }
    collapse = tickGame(collapse, 3)
    assert.equal(collapse.ending, 'great-filter-collapse')
    assert.equal(collapse.stability, 0)

    // 2. Unfinished Dialectic (K >= 3.00 with -25 < relations < 25)
    let dialectic = createInitialState()
    dialectic = {
        ...dialectic,
        activeStage: 'blackhole',
        unlockedStages: ['earth', 'moon', 'mars', 'sun', 'blackhole'],
        relations: 5,
        filterCleared: true,
        powerWatts: kardashevToPower(3.01)
    }
    dialectic = tickGame(dialectic, 1)
    assert.equal(dialectic.ending, 'unfinished-dialectic')
})

test('Persistence serialization roundtrip & malformed input safety', () => {
    let state = createInitialState()
    state = clickCelestial(state).state
    state = { ...state, energySurplus: 420, relations: 18 }

    const raw = serializeState(state)
    const restored = deserializeState(raw)
    assert.ok(restored !== null)
    assert.equal(restored.energySurplus, 420)
    assert.equal(restored.relations, 18)

    assert.equal(deserializeState(null), null)
    assert.equal(deserializeState('{not-json'), null)
    assert.equal(deserializeState(JSON.stringify({ version: 999 })), null)
})
