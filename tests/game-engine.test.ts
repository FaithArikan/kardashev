import test from 'node:test'
import assert from 'node:assert/strict'

import { kardashevToPower, powerToKardashev } from '@/lib/kardashev'
import { CRISES, NEWS_DISPATCHES, STAGE_ORDER, STAGES, UPGRADES } from '@/lib/game/content'
import {
    ascendStage,
    buyUpgrade,
    canBuyUpgrade,
    canExpropriateUpgrade,
    canPrivatizeUpgrade,
    clickCelestial,
    createInitialState,
    deserializeArchive,
    deserializeState,
    expropriateUpgrade,
    formatEta,
    formatPower,
    formatSurplus,
    getDerivedStats,
    getEffectiveRelationsDelta,
    getEffectiveSolidarityCost,
    getExpropriateCost,
    getPrivatizeRefund,
    getUpgradeCost,
    privatizeUpgrade,
    recordEndingInArchive,
    resolveCrisis,
    serializeArchive,
    serializeState,
    setViewedStage,
    tickGame,
    triggerGeneralStrike,
    triggerOverdrive
} from '@/lib/game/engine'

test('Kardashev math & formatting across cosmic scales', () => {
    assert.ok(Math.abs(powerToKardashev(1e6) - 0.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e16) - 1.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e26) - 2.0) < 1e-9)
    assert.ok(Math.abs(powerToKardashev(1e36) - 3.0) < 1e-9)
    assert.ok(Math.abs(kardashevToPower(1.0) - 1e16) < 1)

    const init = createInitialState()
    assert.equal(init.powerWatts, 1e6)
    assert.equal(init.energySurplus, 0)
    assert.equal(init.stability, 100)
    assert.ok(Math.abs(getDerivedStats(init).kardashev - 0.0) < 1e-9)

    // First click adds +1 ES and +3 kW on top of 1 MW
    const firstClick = clickCelestial(init)
    assert.equal(firstClick.gainedSurplus, 1)
    assert.equal(firstClick.gainedPower, 3000)
    assert.equal(firstClick.state.energySurplus, 1)
    assert.equal(firstClick.state.powerWatts, 1_003_000)
    assert.equal(formatSurplus(firstClick.state.energySurplus), '1')
    assert.equal(formatPower(firstClick.state.powerWatts), '1.00 MW')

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

    // Capital Flight slows passive ES during Socialist Transition (15 <= relations < 75), halted by strike
    const transitionState = { ...state, relations: 45, owned: { 'earth-watermills': 5 } }
    assert.ok(getDerivedStats(transitionState).capitalFlightRate > 0)
    const struckTransition = triggerGeneralStrike(transitionState)
    assert.equal(getDerivedStats(struckTransition).capitalFlightRate, 0)
    assert.ok(getDerivedStats(struckTransition).surplusPerSec > getDerivedStats(transitionState).surplusPerSec)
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
    const richWithSolidarity = { ...richNoSolidarity, solidarity: demGrid.solidarityCost! }
    assert.equal(canBuyUpgrade(richWithSolidarity, demGrid.id), true)
    const afterDemGrid = buyUpgrade(richWithSolidarity, demGrid.id)
    assert.equal(afterDemGrid.solidarity, 0)
})

test('Dialectical crises trigger once, resolve cleanly, and stages unlock sequentially', () => {
    let state = createInitialState()
    // Jump power past first historical crisis (K = 0.28)
    state = { ...state, powerWatts: kardashevToPower(0.29) }
    state = tickGame(state, 1)
    assert.equal(state.activeCrisisId, 'crisis-enclosure-act')

    // Simulation and manual clicks pause while crisis is active
    const paused = tickGame(state, 5)
    assert.equal(paused.elapsedSec, state.elapsedSec)
    const blockedClick = clickCelestial(state)
    assert.equal(blockedClick.gainedSurplus, 0)
    assert.equal(blockedClick.state.clickCount, state.clickCount)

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

    // Simulate 1.5 clicks/sec in 1-second steps up to 240 minutes max
    const maxSec = 240 * 60
    for (let sec = 0; sec < maxSec; sec++) {
        if (state.ending) break

        // 1.5 clicks/sec (1 click on even sec, 2 clicks on odd sec)
        const clicks = sec % 2 === 0 ? 1 : 2
        for (let c = 0; c < clicks; c++) {
            state = clickCelestial(state).state
        }

        // Use General Strike on socialism/balanced paths; Market Overdrive on barbarism when biosphere is safe
        if (strategy !== 'barbarism' && state.strikeCooldownSec <= 0 && state.strikeRemainingSec <= 0 && state.overdriveRemainingSec <= 0) {
            state = triggerGeneralStrike(state)
        }
        else if (
            strategy === 'barbarism' &&
            state.overdriveCooldownSec <= 0 &&
            state.overdriveRemainingSec <= 0 &&
            state.strikeRemainingSec <= 0 &&
            (state.filterCleared || state.stability > 38)
        ) {
            state = triggerOverdrive(state)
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

test('Full 2-hour Socialism playthrough reaches Universal Commons in 105-150 min', () => {
    const { state, stageTimes } = simulatePlaythrough('socialism')
    const mins = state.elapsedSec / 60
    console.log('[SIM socialism]', { totalMin: mins.toFixed(2), ending: state.ending, relations: state.relations, stageTimes })

    assert.equal(state.ending, 'universal-commons')
    assert.ok(getDerivedStats(state).kardashev >= 3.0)
    assert.ok(mins >= 105 && mins <= 150, `Expected 105-150 min, got ${mins.toFixed(2)} min`)
})

test('Full 2-hour Barbarism playthrough reaches Singularity of Capital in 105-150 min', () => {
    const { state, stageTimes } = simulatePlaythrough('barbarism')
    const mins = state.elapsedSec / 60
    console.log('[SIM barbarism]', { totalMin: mins.toFixed(2), ending: state.ending, relations: state.relations, stageTimes })

    assert.equal(state.ending, 'singularity-of-capital')
    assert.ok(getDerivedStats(state).kardashev >= 3.0)
    assert.ok(mins >= 105 && mins <= 150, `Expected 105-150 min, got ${mins.toFixed(2)} min`)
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

test('Deregulation Overdrive, mutual exclusion with Strike, and Biosphere collapse ETA', () => {
    let state = createInitialState()
    state = {
        ...state,
        solidarity: 20,
        owned: { 'earth-enclosure': 4 }
    }

    const before = getDerivedStats(state)
    const overdriven = triggerOverdrive(state)
    assert.ok(overdriven.overdriveRemainingSec > 0)
    assert.ok(overdriven.overdriveCooldownSec > 0)
    assert.ok(overdriven.relations < state.relations)
    assert.ok(overdriven.solidarity < state.solidarity)

    const during = getDerivedStats(overdriven)
    assert.ok(during.surplusPerSec > before.surplusPerSec * 1.5)
    assert.ok(during.powerPerSec > before.powerPerSec * 1.35)
    assert.ok(during.stabilityPerSec < 0)
    assert.ok(during.collapseEtaSec !== null && during.collapseEtaSec > 0)

    // Mutual exclusion: cannot trigger Strike while Overdrive is active
    assert.equal(triggerGeneralStrike(overdriven), overdriven)
    assert.equal(triggerOverdrive(overdriven), overdriven)

    // Reverse mutual exclusion: cannot trigger Overdrive while Strike is active
    const struck = triggerGeneralStrike(state)
    assert.equal(triggerOverdrive(struck), struck)

    // formatEta handles minutes and hours cleanly
    assert.equal(formatEta(125), '02:05')
    assert.equal(formatEta(3720), '1h 02m')
})

test('Class Friction (Contradiction) penalizes mixed builds and is halted by General Strike', () => {
    const pure = {
        ...createInitialState(),
        owned: { 'earth-commons-guilds': 6 }
    }
    assert.equal(getDerivedStats(pure).classFrictionRate, 0)

    // Single experimental pair does not trigger friction
    const tinyMix = {
        ...createInitialState(),
        owned: { 'earth-commons-guilds': 1, 'earth-enclosure': 1 }
    }
    assert.equal(getDerivedStats(tinyMix).classFrictionRate, 0)

    // Substantial mixed structures trigger Class Friction
    const mixed = {
        ...createInitialState(),
        owned: { 'earth-commons-guilds': 5, 'earth-enclosure': 5 }
    }
    const mixedStats = getDerivedStats(mixed)
    assert.ok(mixedStats.classFrictionRate > 0.05 && mixedStats.classFrictionRate <= 0.18)

    // General Strike temporarily halts Class Friction
    const struckMixed = triggerGeneralStrike(mixed)
    assert.equal(getDerivedStats(struckMixed).classFrictionRate, 0)
    assert.ok(getDerivedStats(struckMixed).surplusPerSec > mixedStats.surplusPerSec)
})

test('Ending Archive persists unlocked endings, best times, and ignores malformed data', () => {
    let archive = deserializeArchive(null)
    assert.deepEqual(archive, {})

    archive = recordEndingInArchive(archive, 'universal-commons', 3100, 3.01, 1000)
    assert.equal(archive['universal-commons']?.runs, 1)
    assert.equal(archive['universal-commons']?.bestElapsedSec, 3100)

    // Faster second run updates best time and increments run counter
    archive = recordEndingInArchive(archive, 'universal-commons', 2750, 3.04, 2000)
    assert.equal(archive['universal-commons']?.runs, 2)
    assert.equal(archive['universal-commons']?.bestElapsedSec, 2750)
    assert.equal(archive['universal-commons']?.finalK, 3.04)

    archive = recordEndingInArchive(archive, 'great-filter-collapse', 420, 0.78, 3000)

    const raw = serializeArchive(archive)
    const restored = deserializeArchive(raw)
    assert.equal(Object.keys(restored).length, 2)
    assert.equal(restored['universal-commons']?.bestElapsedSec, 2750)
    assert.equal(restored['great-filter-collapse']?.runs, 1)

    assert.deepEqual(deserializeArchive('{bad-json'), {})
})

test('Balanced mixed playthrough with Class Friction completes in 105-150 min', () => {
    const { state, stageTimes } = simulatePlaythrough('balanced')
    const mins = state.elapsedSec / 60
    console.log('[SIM balanced]', { totalMin: mins.toFixed(2), ending: state.ending, relations: state.relations, stageTimes })

    assert.ok(state.ending !== null && state.ending !== 'great-filter-collapse')
    assert.ok(getDerivedStats(state).kardashev >= 3.0)
    assert.ok(mins >= 105 && mins <= 150, `Expected 105-150 min, got ${mins.toFixed(2)} min`)
})

test('Expropriate & Privatize allow mid-run pivots and reduce Class Friction', () => {
    const enclosure = UPGRADES.find(u => u.id === 'earth-enclosure')!
    const guilds = UPGRADES.find(u => u.id === 'earth-commons-guilds')!

    let state = createInitialState()
    state = {
        ...state,
        energySurplus: 200,
        solidarity: 10,
        owned: { 'earth-enclosure': 2, 'earth-commons-guilds': 2 }
    }

    assert.ok(getDerivedStats(state).classFrictionRate > 0)
    assert.equal(canExpropriateUpgrade(state, enclosure.id), true)

    // Expropriate 1 Barbarism unit -> removes Class Friction, costs ES, adds Solidarity & shifts Relations +
    const exprCost = getExpropriateCost(enclosure)
    state = expropriateUpgrade(state, enclosure.id)
    assert.equal(state.owned[enclosure.id], 1)
    assert.equal(state.energySurplus, 200 - exprCost)
    assert.equal(state.expropriations, 1)
    assert.ok(state.relations > 0)
    assert.equal(getDerivedStats(state).classFrictionRate, 0)

    // Privatize 1 Socialism unit -> grants ES refund, lowers Solidarity & shifts Relations -
    assert.equal(canPrivatizeUpgrade(state, guilds.id), true)
    const beforeSurplus = state.energySurplus
    const beforeRel = state.relations
    const refund = getPrivatizeRefund(guilds)
    state = privatizeUpgrade(state, guilds.id)
    assert.equal(state.owned[guilds.id], 1)
    assert.equal(state.energySurplus, beforeSurplus + refund)
    assert.equal(state.privatizations, 1)
    assert.ok(state.relations < beforeRel)
})

test('Sun & Black Hole late-game tension: Imperial Overstretch, Coordination Lag & Run Breakdown metrics', () => {
    // 1. Imperial Overstretch on Sun under Barbarism, suppressed by Market Overdrive
    const barbSun = {
        ...createInitialState(),
        activeStage: 'sun' as const,
        viewedStage: 'sun' as const,
        unlockedStages: ['earth', 'moon', 'mars', 'sun'] as Array<'earth' | 'moon' | 'mars' | 'sun'>,
        filterCleared: true,
        relations: -80,
        owned: { 'sun-collectors': 3 }
    }
    const barbStats = getDerivedStats(barbSun)
    assert.ok(barbStats.imperialOverstretchRate > 0.1)
    const overdriven = triggerOverdrive(barbSun)
    assert.equal(getDerivedStats(overdriven).imperialOverstretchRate, 0)

    // 2. Relativistic Coordination Lag on Black Hole under Socialism with low Solidarity, cleared at target or Strike
    const socBhLow = {
        ...createInitialState(),
        activeStage: 'blackhole' as const,
        viewedStage: 'blackhole' as const,
        unlockedStages: ['earth', 'moon', 'mars', 'sun', 'blackhole'] as Array<'earth' | 'moon' | 'mars' | 'sun' | 'blackhole'>,
        filterCleared: true,
        relations: 60,
        solidarity: 120,
        owned: { 'bh-siphon': 2 }
    }
    const bhStatsLow = getDerivedStats(socBhLow)
    assert.ok(bhStatsLow.coordinationLagRate > 0.1)
    assert.equal(getDerivedStats(triggerGeneralStrike(socBhLow)).coordinationLagRate, 0)
    assert.equal(getDerivedStats({ ...socBhLow, solidarity: bhStatsLow.coordinationTargetSolidarity }).coordinationLagRate, 0)
    // Dynamic Coordination target grows as more structures are built in the stage
    const moreBhStructs = getDerivedStats({ ...socBhLow, owned: { 'bh-siphon': 8 } })
    assert.ok(moreBhStructs.coordinationTargetSolidarity > bhStatsLow.coordinationTargetSolidarity)

    // 3. Run Breakdown metrics track rent siphoned, peak solidarity, and lowest stability
    const clicked = clickCelestial(barbSun)
    assert.ok(clicked.state.totalRentSiphoned > 0)
    const ticked = tickGame({ ...createInitialState(), relations: -80, owned: { 'earth-shale': 3 } }, 5)
    assert.ok(ticked.lowestStability < 100)
})

test('Historical news dispatches cover all stages, trigger once per condition, and respect ideology branches', () => {
    assert.ok(NEWS_DISPATCHES.length >= 50)

    const uniqueIds = new Set(NEWS_DISPATCHES.map(d => d.id))
    assert.equal(uniqueIds.size, NEWS_DISPATCHES.length)

    for (const stage of STAGE_ORDER) {
        assert.ok(NEWS_DISPATCHES.some(d => d.stage === stage), `Expected news dispatches for stage ${stage}`)
    }

    // Crossing K = 0.045 on Earth with positive relations fires neutral + socialist dispatches, not barbaric
    let state = {
        ...createInitialState(),
        powerWatts: kardashevToPower(0.05),
        relations: 10
    }
    state = tickGame(state, 1)
    assert.ok(state.seenDispatches.includes('news-earth-hearth'))
    assert.ok(state.seenDispatches.includes('news-earth-guild-charter'))
    assert.equal(state.seenDispatches.includes('news-earth-mill-toll'), false)
    assert.ok(state.dispatches.some(d => d.id === 'news-earth-guild-charter'))

    // Ticking again does not duplicate already-seen dispatches
    const countBefore = state.dispatches.length
    state = tickGame(state, 1)
    assert.equal(state.dispatches.length, countBefore)

    // Moon dispatches do not fire while still on Earth even if K >= 0.91
    const highEarth = tickGame({ ...createInitialState(), powerWatts: kardashevToPower(0.92) }, 1)
    assert.equal(highEarth.seenDispatches.includes('news-moon-shackleton'), false)

    // Moon dispatches fire once activeStage is 'moon'
    const onMoon = tickGame(
        {
            ...createInitialState(),
            activeStage: 'moon',
            viewedStage: 'moon',
            unlockedStages: ['earth', 'moon'],
            powerWatts: kardashevToPower(0.91)
        },
        1
    )
    assert.ok(onMoon.seenDispatches.includes('news-moon-shackleton'))
})

test('Past-stage Relations exploit is blocked and Capital Veto requires Solidarity or General Strike', () => {
    const earthCommons = UPGRADES.find(u => u.id === 'earth-commons-guilds')!
    const marsBarbaricState = {
        ...createInitialState(),
        activeStage: 'mars' as const,
        viewedStage: 'earth' as const,
        unlockedStages: ['earth', 'moon', 'mars'] as Array<'earth' | 'moon' | 'mars'>,
        powerWatts: kardashevToPower(1.1),
        energySurplus: 1_000_000,
        relations: -80,
        solidarity: 200
    }

    // Buying cheap Earth Commons while activeStage is Mars cannot swing galactic Relations
    assert.equal(getEffectiveRelationsDelta(earthCommons, 'mars'), 0)
    const afterEarthBuy = buyUpgrade(marsBarbaricState, earthCommons.id)
    assert.equal(afterEarthBuy.relations, -80)

    // Under entrenched Capital (relations = -60) with 0 Solidarity, Capital Veto blocks Commons
    const entrenchedCapital = {
        ...createInitialState(),
        energySurplus: 1000,
        relations: -60,
        solidarity: 0
    }
    assert.ok(getEffectiveSolidarityCost(entrenchedCapital, earthCommons) > 0)
    assert.equal(canBuyUpgrade(entrenchedCapital, earthCommons.id), false)

    // General Strike waives Capital Veto and allows founding Commons
    const struck = triggerGeneralStrike(entrenchedCapital)
    assert.equal(getEffectiveSolidarityCost(struck, earthCommons), 0)
    assert.equal(canBuyUpgrade(struck, earthCommons.id), true)

    // Capital actively suppresses Solidarity when not in Strike
    const suppressed = getDerivedStats({ ...entrenchedCapital, solidarity: 20 })
    assert.ok(suppressed.solidarityPerSec < 0)
})
