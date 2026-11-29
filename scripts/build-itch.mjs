import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { obfuscateChunksDir } from './obfuscate-chunks.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const tmpDir = path.join(rootDir, '.tmp-itch-build')
const distDir = path.join(rootDir, 'dist')
const zipPath = path.join(distDir, 'socialism-or-barbarism-itch.zip')

const run = (cmd, args, opts = {}) => {
    const res = spawnSync(cmd, args, {
        stdio: 'inherit',
        ...opts
    })
    if (res.status !== 0) {
        throw new Error(`${cmd} ${args.join(' ')} failed with exit code ${res.status}`)
    }
}

const walkFiles = (dir, ext) => {
    const out = []
    if (!fs.existsSync(dir)) return out
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) out.push(...walkFiles(full, ext))
        else if (entry.name.endsWith(ext)) out.push(full)
    }
    return out
}

async function main() {
    fs.rmSync(tmpDir, { recursive: true, force: true })
    fs.mkdirSync(tmpDir, { recursive: true })

    // Stage project files into isolated build directory
    fs.cpSync(path.join(rootDir, 'src'), path.join(tmpDir, 'src'), { recursive: true })
    fs.cpSync(path.join(rootDir, 'public'), path.join(tmpDir, 'public'), { recursive: true })

    for (const file of ['package.json', 'tsconfig.json', 'postcss.config.mjs']) {
        fs.copyFileSync(path.join(rootDir, file), path.join(tmpDir, file))
    }

    // Link node_modules (junction on Windows avoids admin requirement)
    fs.symlinkSync(
        path.join(rootDir, 'node_modules'),
        path.join(tmpDir, 'node_modules'),
        process.platform === 'win32' ? 'junction' : 'dir'
    )

    // Strip non-game routes & studio-only assets from itch.io package
    for (const rel of [
        'src/pages/api',
        'src/pages/work',
        'src/pages/contact.tsx',
        'src/pages/studio.tsx',
        'public/videos/ozymandias-logo.mp4'
    ]) {
        fs.rmSync(path.join(tmpDir, rel), { recursive: true, force: true })
    }

    // Launch directly into the game at index.html
    fs.writeFileSync(
        path.join(tmpDir, 'src/pages/index.tsx'),
        `export { default } from '@/pages/play'\n`,
        'utf8'
    )

    // Static export config (relative ./_next paths are rewritten post-build so next/font compiles cleanly under webpack)
    const itchNextConfig = `import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
    output: 'export',
    poweredByHeader: false,
    devIndicators: false,
    productionBrowserSourceMaps: false,
    typescript: { ignoreBuildErrors: true },
    images: { unoptimized: true },
    experimental: {
        optimizePackageImports: ['lucide-react'],
        cpus: 1,
        workerThreads: false
    }
}

export default nextConfig
`
    fs.writeFileSync(path.join(tmpDir, 'next.config.ts'), itchNextConfig, 'utf8')

    // Build static export with webpack so chunk filenames stay hex-only
    // (Turbopack emits ".." in hashed chunk names, which itch.zone's CDN blocks as path traversal)
    const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next')
    run(process.execPath, [nextBin, 'build', '--webpack'], {
        cwd: tmpDir,
        env: {
            ...process.env,
            NODE_ENV: 'production',
            NEXT_PUBLIC_ITCH_BUILD: '1'
        }
    })

    const outDir = path.join(tmpDir, 'out')

    // Obfuscate game/app JS chunks and inject domain lock
    const obfuscatedCount = obfuscateChunksDir(path.join(outDir, '_next', 'static', 'chunks'))

    if (obfuscatedCount === 0) {
        throw new Error('No app chunks matched for obfuscation; check APP_CHUNK_MARKERS.')
    }

    // Rewrite leading-slash _next references to relative paths for itch.io subpath embeds
    const chunksDir = path.join(outDir, '_next', 'static', 'chunks')
    for (const jsFile of walkFiles(chunksDir, '.js')) {
        if (path.basename(jsFile).startsWith('webpack-')) {
            const js = fs.readFileSync(jsFile, 'utf8')
            fs.writeFileSync(jsFile, js.replace(/"\/_next\/"/g, '"./_next/"'), 'utf8')
        }
    }

    for (const cssFile of walkFiles(path.join(outDir, '_next', 'static', 'css'), '.css')) {
        const css = fs.readFileSync(cssFile, 'utf8')
        fs.writeFileSync(cssFile, css.replace(/url\(\/_next\/static\//g, 'url(../'), 'utf8')
    }

    const htmlFiles = walkFiles(outDir, '.html')
    for (const htmlFile of htmlFiles) {
        const html = fs.readFileSync(htmlFile, 'utf8')
        const fixed = html
            .replace(/(href|src)="\/_next\//g, '$1="./_next/')
            .replace(/(href|src)="\/favicon\.svg"/g, '$1="./favicon.svg"')
        fs.writeFileSync(htmlFile, fixed, 'utf8')
    }

    // Remove any .map files defensively
    for (const mapFile of walkFiles(outDir, '.map')) {
        fs.rmSync(mapFile, { force: true })
    }

    // Package zip ready for itch.io upload
    fs.mkdirSync(distDir, { recursive: true })
    fs.rmSync(zipPath, { force: true })

    if (process.platform === 'win32') {
        run('pwsh', [
            '-NoProfile',
            '-Command',
            `Compress-Archive -Path '${path.join(outDir, '*')}' -DestinationPath '${zipPath}' -Force`
        ])
    } else {
        run('zip', ['-r', zipPath, '.'], { cwd: outDir })
    }

    const sizeMb = (fs.statSync(zipPath).size / (1024 * 1024)).toFixed(2)
    console.log(`\n[ok] itch.io package created: ${path.relative(rootDir, zipPath)} (${sizeMb} MB, ${obfuscatedCount} chunks obfuscated)`)
}

try {
    await main()
} finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}
