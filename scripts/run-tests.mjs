import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const tmpDir = path.join(rootDir, '.tmp-test')

const sourceFiles = [
    path.join(rootDir, 'src/lib/kardashev.ts'),
    path.join(rootDir, 'src/lib/game/types.ts'),
    path.join(rootDir, 'src/lib/game/content.ts'),
    path.join(rootDir, 'src/lib/game/engine.ts'),
    path.join(rootDir, 'tests/game-engine.test.ts')
]

const rewriteAliasImports = (code, outFilePath) => {
    const outFileDir = path.dirname(outFilePath)
    return code.replace(
        /((?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"])@\/([^'"]+)(['"])/g,
        (_match, prefix, target, suffix) => {
            const resolvedTarget = path.join(tmpDir, 'src', target)
            let rel = path.relative(outFileDir, resolvedTarget).replace(/\\/g, '/')
            if (!rel.startsWith('.')) rel = `./${rel}`
            if (!rel.endsWith('.js')) rel = `${rel}.js`
            return `${prefix}${rel}${suffix}`
        }
    ).replace(
        /(from\s+['"])(\.[^'"]+)(['"])/g,
        (match, prefix, target, suffix) => {
            if (target.endsWith('.js') || target.endsWith('.json')) return match
            return `${prefix}${target}.js${suffix}`
        }
    )
}

try {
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

        const rewritten = rewriteAliasImports(result.outputText, outPath)
        fs.writeFileSync(outPath, rewritten, 'utf8')
    }

    fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ type: 'module' }),
        'utf8'
    )

    const testEntry = path.join(tmpDir, 'tests/game-engine.test.js')
    const run = spawnSync(process.execPath, ['--test', testEntry], {
        stdio: 'inherit'
    })

    process.exitCode = run.status ?? 1
}
finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}
