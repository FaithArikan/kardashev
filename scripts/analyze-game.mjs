import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const tmpDir = path.join(rootDir, '.tmp-analyze')

const sourceFiles = [
    path.join(rootDir, 'src/lib/kardashev.ts'),
    path.join(rootDir, 'src/lib/game/types.ts'),
    path.join(rootDir, 'src/lib/game/content.ts'),
    path.join(rootDir, 'src/lib/game/engine.ts')
]

const rewriteAliasImports = (code, outFilePath) => {
    const outFileDir = path.dirname(outFilePath)
    return code
        .replace(
            /((?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"])@\/([^'"]+)(['"])/g,
            (_match, prefix, target, suffix) => {
                const resolvedTarget = path.join(tmpDir, 'src', target)
                let rel = path.relative(outFileDir, resolvedTarget).replace(/\\/g, '/')
                if (!rel.startsWith('.')) rel = `./${rel}`
                if (!rel.endsWith('.js')) rel = `${rel}.js`
                return `${prefix}${rel}${suffix}`
            }
        )
        .replace(
            /(from\s+['"])(\.[^'"]+)(['"])/g,
            (match, prefix, target, suffix) => {
                if (target.endsWith('.js') || target.endsWith('.json')) return match
                return `${prefix}${target}.js${suffix}`
            }
        )
}

function compileEngine() {
    fs.rmSync(tmpDir, { recursive: true, force: true })
    fs.mkdirSync(tmpDir, { recursive: true })

    for (const absSrc of sourceFiles) {
        const rel = path.relative(rootDir, absSrc)
        const outPath = path.join(tmpDir, rel.replace(/\.ts$/, '.js'))
        fs.mkdirSync(path.dirname(outPath), { recursive: true })

        const sourceText = fs.readFileSync(absSrc, 'utf8')
        const result = ts.transpileModule(sourceText, {
            fileName: absSrc,
            compilerOptions: {
                target: ts.ScriptTarget.ES2022,
                module: ts.ModuleKind.ESNext,
                moduleResolution: ts.ModuleResolutionKind.Bundler,
                strict: true,
                esModuleInterop: true
            }
        })

        fs.writeFileSync(outPath, rewriteAliasImports(result.outputText, outPath), 'utf8')
    }

    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ type: 'module' }), 'utf8')
}

function simulate(engine, content, opts) {
    const {
        name,
        strategy, // 'socialism' | 'barbarism' | 'balanced' | 'reckless-barbarism'
        cps,
        useStrike = false,
        buyMode = 'highest-tier', // 'highest-tier' | 'cheapest' | 'smart-roi'
        maxMin = 300
    } = opts

    let state = engine.createInitialState()
    const stageTimes = {}
    const stageBottlenecks = {}
    const eraTimes = { '0.18': null, '0.45': null, '0.68': null }
    let prevStage = state.activeStage
    let stageStartSec = 0
    let kReachedSec = null
    let esReachedSec = null
    let minStability = 100
    let minStabilityAt = '-'
    let maxDeadZoneSec = 0
    let curDeadZoneSec = 0
    let maxDeadZoneStage = '-'
    let totalPurchases = 0
    let totalClicks = 0
    let strikesUsed = 0
    let clickAccum = 0
    let lateStageSec = 0
    let coordLagSec = 0
    const stageEntrySol = {}

    for (let sec = 0; sec < maxMin * 60; sec++) {
        if (state.ending) break

        let clicks = 0
        if (cps === 0) {
            if (Object.keys(state.owned).length === 0) clicks = 1
        } else {
            clickAccum += cps
            clicks = Math.floor(clickAccum)
            clickAccum -= clicks
        }
        for (let c = 0; c < clicks; c++) {
            state = engine.clickCelestial(state).state
            totalClicks++
        }

        if (useStrike && state.strikeCooldownSec <= 0 && state.strikeRemainingSec <= 0) {
            state = engine.triggerGeneralStrike(state)
            strikesUsed++
        }

        if (state.activeCrisisId) {
            const crisis = content.CRISES.find(c => c.id === state.activeCrisisId)
            let idx = 0
            if (strategy === 'socialism') {
                idx = crisis.choices.findIndex(c => c.alignment === 'socialism')
            } else if (strategy === 'barbarism' || strategy === 'reckless-barbarism') {
                idx = crisis.choices.findIndex(c => c.alignment === 'barbarism')
            } else {
                idx = state.resolvedCrises.length % crisis.choices.length
            }
            state = engine.resolveCrisis(state, Math.max(0, idx))
        }

        const stats = engine.getDerivedStats(state)

        if (state.activeStage === 'sun' || state.activeStage === 'blackhole') {
            lateStageSec++
            if (stats.coordinationLagRate > 0) coordLagSec++
        }

        if (eraTimes['0.18'] === null && stats.kardashev >= 0.18) eraTimes['0.18'] = state.elapsedSec
        if (eraTimes['0.45'] === null && stats.kardashev >= 0.45) eraTimes['0.45'] = state.elapsedSec
        if (eraTimes['0.68'] === null && stats.kardashev >= 0.68) eraTimes['0.68'] = state.elapsedSec

        if (!state.filterCleared && state.stability < minStability) {
            minStability = state.stability
            minStabilityAt = `${state.activeStage} K=${stats.kardashev.toFixed(2)} @${(state.elapsedSec / 60).toFixed(1)}m`
        }

        const stageDef = content.STAGES[state.activeStage]
        if (stageDef.nextStage) {
            if (kReachedSec === null && stats.kardashev >= stageDef.targetK) kReachedSec = state.elapsedSec
            if (esReachedSec === null && state.energySurplus >= stageDef.ascensionCost) esReachedSec = state.elapsedSec
        }

        if (stats.canAscend) {
            stageTimes[prevStage] = (state.elapsedSec - stageStartSec) / 60
            const waitFor = (kReachedSec ?? state.elapsedSec) > (esReachedSec ?? state.elapsedSec) ? 'K' : 'ES'
            const gapSec = Math.abs((kReachedSec ?? state.elapsedSec) - (esReachedSec ?? state.elapsedSec))
            stageBottlenecks[prevStage] = `${waitFor}(+${gapSec}s)`
            state = engine.ascendStage(state)
            stageEntrySol[state.activeStage] = Math.round(state.solidarity)
            prevStage = state.activeStage
            stageStartSec = state.elapsedSec
            kReachedSec = null
            esReachedSec = null
            curDeadZoneSec = 0
        }

        const candidates = content.UPGRADES.filter(u => u.stage === state.activeStage).filter(u => {
            if (strategy === 'socialism') return u.alignment !== 'barbarism'
            if (strategy === 'barbarism' || strategy === 'reckless-barbarism') return u.alignment !== 'socialism'
            return true
        })

        let bought = false
        if (buyMode === 'smart-roi') {
            const curStats = engine.getDerivedStats(state)
            const esPerSecTotal = curStats.surplusPerSec + curStats.clickSurplus * cps * (1 - curStats.capitalRentRate)
            const remainingEs = Math.max(0, stageDef.ascensionCost - state.energySurplus)
            const timeToAscendSec = esPerSecTotal > 0 ? remainingEs / esPerSecTotal : Infinity
            const affordable = candidates.filter(u => engine.canBuyUpgrade(state, u.id))

            if (affordable.length > 0) {
                affordable.sort((a, b) => {
                    const ca = engine.getUpgradeCost(a, state.owned[a.id] ?? 0)
                    const cb = engine.getUpgradeCost(b, state.owned[b.id] ?? 0)
                    const ra = a.surplusPerSec + a.clickSurplusBonus * cps
                    const rb = b.surplusPerSec + b.clickSurplusBonus * cps
                    return (ca / ra) - (cb / rb)
                })
                const best = affordable[0]
                const cost = engine.getUpgradeCost(best, state.owned[best.id] ?? 0)
                const gainPerSec = best.surplusPerSec + best.clickSurplusBonus * cps
                const paybackSec = cost / Math.max(0.01, gainPerSec)
                const needK = stageDef.nextStage && curStats.kardashev < stageDef.targetK

                if (!stageDef.nextStage || needK || paybackSec < timeToAscendSec * 0.85) {
                    state = engine.buyUpgrade(state, best.id)
                    bought = true
                    totalPurchases++
                }
            }
        } else if (buyMode === 'cheapest') {
            const affordable = candidates.filter(u => engine.canBuyUpgrade(state, u.id))
            affordable.sort((a, b) =>
                engine.getUpgradeCost(a, state.owned[a.id] ?? 0) - engine.getUpgradeCost(b, state.owned[b.id] ?? 0)
            )
            if (affordable.length > 0) {
                state = engine.buyUpgrade(state, affordable[0].id)
                bought = true
                totalPurchases++
            }
        } else {
            for (let i = candidates.length - 1; i >= 0; i--) {
                const u = candidates[i]
                if (engine.canBuyUpgrade(state, u.id)) {
                    if (strategy === 'barbarism' && !state.filterCleared && state.stability < 28 && u.stabilityPerSec < 0) continue
                    if (strategy === 'reckless-barbarism' && u.stabilityPerSec > 0) continue
                    state = engine.buyUpgrade(state, u.id)
                    bought = true
                    totalPurchases++
                    break
                }
            }
        }

        if (bought) {
            curDeadZoneSec = 0
        } else {
            curDeadZoneSec++
            if (curDeadZoneSec > maxDeadZoneSec) {
                maxDeadZoneSec = curDeadZoneSec
                maxDeadZoneStage = `${state.activeStage}@${(state.elapsedSec / 60).toFixed(1)}m`
            }
        }

        state = engine.tickGame(state, 1)
    }

    stageTimes[prevStage] = (state.elapsedSec - stageStartSec) / 60
    const finalStats = engine.getDerivedStats(state)

    return {
        Scenario: name,
        Ending: state.ending ?? 'TIMEOUT',
        'Total(m)': Number((state.elapsedSec / 60).toFixed(2)),
        'Earth(m)': stageTimes.earth ? Number(stageTimes.earth.toFixed(1)) : '-',
        'Moon(m)': stageTimes.moon ? Number(stageTimes.moon.toFixed(1)) : '-',
        'Mars(m)': stageTimes.mars ? Number(stageTimes.mars.toFixed(1)) : '-',
        'Sun(m)': stageTimes.sun ? Number(stageTimes.sun.toFixed(1)) : '-',
        'BH(m)': stageTimes.blackhole ? Number(stageTimes.blackhole.toFixed(1)) : '-',
        Rel: state.relations,
        'MinStab%': `${minStability.toFixed(1)}%`,
        Purchases: totalPurchases,
        Bottlenecks: Object.entries(stageBottlenecks).map(([s, b]) => `${s[0].toUpperCase()}:${b}`).join(' '),
        FinalK: Number(finalStats.kardashev.toFixed(3)),
        MinStabAt: minStabilityAt,
        MaxWait: `${maxDeadZoneSec}s (${maxDeadZoneStage})`,
        EntrySol: Object.entries(stageEntrySol).map(([s, v]) => `${s[0].toUpperCase()}:${v}`).join(' '),
        PeakSol: Math.round(state.peakSolidarity),
        CoordLag: lateStageSec > 0 ? `${Math.round((coordLagSec / lateStageSec) * 100)}%` : '-'
    }
}

try {
    compileEngine()
    const engine = await import(pathToFileURL(path.join(tmpDir, 'src/lib/game/engine.js')).href)
    const content = await import(pathToFileURL(path.join(tmpDir, 'src/lib/game/content.js')).href)

    const scenarios = [
        { name: 'Idle 0cps (Socialism, greedy)', strategy: 'socialism', cps: 0, useStrike: false },
        { name: 'Idle 0cps (Barbarism, greedy)', strategy: 'barbarism', cps: 0, useStrike: false },
        { name: 'Casual 0.5cps (Socialism, greedy)', strategy: 'socialism', cps: 0.5, useStrike: true },
        { name: 'Standard 1.5cps (Socialism, greedy)', strategy: 'socialism', cps: 1.5, useStrike: true },
        { name: 'Standard 1.5cps (Barbarism, greedy)', strategy: 'barbarism', cps: 1.5, useStrike: false },
        { name: 'Standard 1.5cps (Balanced, no strike)', strategy: 'balanced', cps: 1.5, useStrike: false },
        { name: 'Smart Saver 0cps (Socialism)', strategy: 'socialism', cps: 0, useStrike: false, buyMode: 'smart-roi' },
        { name: 'Smart Saver 1.5cps (Socialism)', strategy: 'socialism', cps: 1.5, useStrike: true, buyMode: 'smart-roi' },
        { name: 'Speedrun 5cps (Socialism, smart)', strategy: 'socialism', cps: 5, useStrike: true, buyMode: 'smart-roi' },
        { name: 'Smart ROI 1.5cps (Barbarism)', strategy: 'barbarism', cps: 1.5, useStrike: false, buyMode: 'smart-roi' },
        { name: 'Reckless 1.5cps (Barbarism, no stab)', strategy: 'reckless-barbarism', cps: 1.5, useStrike: false }
    ]

    const rows = scenarios.map(s => simulate(engine, content, s))

    console.log('\n=== KARDASHEV GAME BALANCE & DIFFICULTY REPORT ===\n')
    console.table(rows.map(({ FinalK, MinStabAt, MaxWait, Bottlenecks, ...main }) => main))

    console.log('\n=== BOTTLENECKS, STABILITY & SOLIDARITY DETAILS ===\n')
    console.table(rows.map(r => ({
        Scenario: r.Scenario,
        Ending: r.Ending,
        MinStab: `${r['MinStab%']} (${r.MinStabAt})`,
        EntrySol: r.EntrySol || '-',
        PeakSol: r.PeakSol,
        CoordLag: r.CoordLag,
        MaxWait: r.MaxWait
    })))
}
finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}
