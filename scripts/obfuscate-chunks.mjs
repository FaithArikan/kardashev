import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import JavaScriptObfuscator from 'javascript-obfuscator'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

export const ALLOWED_DOMAINS = [
    '.itch.io',
    '.itch.zone',
    '.hwcdn.net',
    'ozymandias.games',
    '.ozymandias.games'
]

const APP_CHUNK_MARKERS = [
    'ozymandias.games',
    'Ozymandias',
    'Socialism or Barbarism',
    'Kardashev',
    'earth-watermills',
    'umbra:kardashev-game',
    'milkyway.jpg',
    'UPGRADE_MODEL_MANIFEST',
    'accretion',
    'barbarism',
    'expropriate'
]

const walkJsFiles = (dir) => {
    const out = []
    if (!fs.existsSync(dir)) return out
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) out.push(...walkJsFiles(full))
        else if (entry.name.endsWith('.js')) out.push(full)
    }
    return out
}

export function obfuscateChunksDir(chunksDir) {
    const jsFiles = walkJsFiles(chunksDir)
    let count = 0

    for (const file of jsFiles) {
        const code = fs.readFileSync(file, 'utf8')
        const isAppChunk = APP_CHUNK_MARKERS.some(marker => code.includes(marker))
        if (!isAppChunk) continue

        const isLargeBundle = code.length > 300_000

        const result = JavaScriptObfuscator.obfuscate(code, {
            compact: true,
            controlFlowFlattening: true,
            controlFlowFlatteningThreshold: isLargeBundle ? 0.2 : 0.45,
            deadCodeInjection: !isLargeBundle,
            deadCodeInjectionThreshold: isLargeBundle ? 0 : 0.2,
            debugProtection: false,
            disableConsoleOutput: true,
            domainLock: ALLOWED_DOMAINS,
            domainLockRedirectUrl: 'https://ozymandiasgames.itch.io/',
            identifierNamesGenerator: 'hexadecimal',
            numbersToExpressions: !isLargeBundle,
            renameGlobals: false,
            selfDefending: false,
            simplify: true,
            splitStrings: true,
            splitStringsChunkLength: 8,
            stringArray: true,
            stringArrayCallsTransform: true,
            stringArrayCallsTransformThreshold: 0.75,
            stringArrayEncoding: ['rc4'],
            stringArrayIndexShift: true,
            stringArrayRotate: true,
            stringArrayShuffle: true,
            stringArrayWrappersCount: isLargeBundle ? 1 : 2,
            stringArrayWrappersChainedCalls: true,
            stringArrayThreshold: 0.85,
            target: 'browser'
        })

        fs.writeFileSync(file, result.getObfuscatedCode(), 'utf8')
        count += 1
        const kb = (fs.statSync(file).size / 1024).toFixed(1)
        console.log(`[obfuscated] ${path.relative(chunksDir, file)} (${kb} KB)`)
    }

    return count
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
    const targetDir = process.argv[2]
        ? path.resolve(process.argv[2])
        : path.join(rootDir, '.next', 'static', 'chunks')

    if (!fs.existsSync(targetDir)) {
        console.error(`Chunks directory not found: ${targetDir}. Run "npm run build" first.`)
        process.exit(1)
    }

    const count = obfuscateChunksDir(targetDir)
    console.log(`\n[ok] Obfuscated ${count} chunk(s) in ${path.relative(rootDir, targetDir)}`)
}
