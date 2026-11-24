import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const MODELS_DIR = path.resolve('public/models/upgrades')
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'glb-opt-'))

const PRESERVE_HIERARCHY = new Set([
    'earth-watermills__windmill-stylized.glb',
    'earth-four-day__k07-drone.glb',
    'mars-soletta__solarpanel.glb',
    'sun-weyland__star-sparrow-modular-spaceship.glb',
    'earth-democratic-grid__wind-turbine.glb',
    'moon-toll-sats__satellite-comms.glb'
])

const REQUIRED_NODES = {
    'earth-democratic-grid__wind-turbine.glb': ['Windturbine Blades_1'],
    'moon-toll-sats__satellite-comms.glb': ['Arm']
}

const inspectGlb = (filePath) => {
    const buf = fs.readFileSync(filePath)
    if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) {
        throw new Error(`Invalid GLB header: ${filePath}`)
    }
    const jsonLen = buf.readUInt32LE(12)
    const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'))
    const accessors = gltf.accessors || []
    let tris = 0
    for (const m of gltf.meshes || []) {
        for (const p of m.primitives || []) {
            if (p.indices !== undefined) {
                tris += Math.floor((accessors[p.indices]?.count || 0) / 3)
            } else if (p.attributes?.POSITION !== undefined) {
                tris += Math.floor((accessors[p.attributes.POSITION]?.count || 0) / 3)
            }
        }
    }
    const anims = (gltf.animations || []).length
    const skins = (gltf.skins || []).length
    const exts = gltf.extensionsUsed || []
    const nodeNames = new Set((gltf.nodes || []).map((n) => n.name).filter(Boolean))
    return { kb: Math.round(buf.length / 1024), bytes: buf.length, tris, anims, skins, exts, nodeNames }
}

const runCli = (args) => {
    const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
    const res = spawnSync(cmd, ['--yes', '@gltf-transform/cli', ...args], {
        encoding: 'utf8',
        shell: process.platform === 'win32'
    })
    if (res.status !== 0) {
        throw new Error(`gltf-transform ${args[0]} failed (${res.status}):\n${res.stderr || res.stdout}`)
    }
}

const buildOptimizeArgs = (inFile, outFile, fileName, tris, errorOverride) => {
    const args = [
        'optimize',
        inFile,
        outFile,
        '--compress', 'meshopt',
        '--meshopt-level', 'high',
        '--texture-compress', 'webp',
        '--texture-size', '512',
        '--prune', 'true',
        '--prune-solid-textures', 'true',
        '--resample', 'true'
    ]

    if (PRESERVE_HIERARCHY.has(fileName)) {
        args.push('--flatten', 'false', '--join', 'false', '--instance', 'false')
    } else {
        args.push('--flatten', 'true', '--join', 'true', '--palette', 'true')
    }

    if (fileName === 'earth-watermills__windmill-stylized.glb') {
        args.push('--simplify', 'false')
    } else if (tris > 3200) {
        const ratio = Math.max(0.05, Number((2500 / tris).toFixed(3)))
        args.push('--simplify', 'true', '--simplify-ratio', String(ratio), '--simplify-error', String(errorOverride ?? 0.02))
    } else {
        args.push('--simplify', 'false')
    }

    return args
}

const files = fs.readdirSync(MODELS_DIR).filter((f) => f.endsWith('.glb')).sort()
const results = []
let totalBeforeBytes = 0
let totalAfterBytes = 0
let totalBeforeTris = 0
let totalAfterTris = 0

try {
    for (const file of files) {
        const srcPath = path.join(MODELS_DIR, file)
        const before = inspectGlb(srcPath)
        totalBeforeBytes += before.bytes
        totalBeforeTris += before.tris

        let workInput = srcPath
        const mrTmp = path.join(TMP_DIR, `mr_${file}`)
        if (before.exts.includes('KHR_materials_pbrSpecularGlossiness')) {
            runCli(['metalrough', srcPath, mrTmp])
            workInput = mrTmp
        }

        const outTmp = path.join(TMP_DIR, `opt_${file}`)
        runCli(buildOptimizeArgs(workInput, outTmp, file, before.tris, 0.02))

        let after = inspectGlb(outTmp)
        if (
            before.tris > 3200 &&
            file !== 'earth-watermills__windmill-stylized.glb' &&
            after.tris > 4500
        ) {
            runCli(buildOptimizeArgs(workInput, outTmp, file, before.tris, 0.05))
            after = inspectGlb(outTmp)
        }

        if (after.tris <= 0) {
            throw new Error(`Validation failed: ${file} has 0 triangles after optimization`)
        }
        if (before.anims > 0 && after.anims !== before.anims) {
            throw new Error(`Validation failed: ${file} lost animations (${before.anims} -> ${after.anims})`)
        }
        if (after.exts.includes('KHR_materials_pbrSpecularGlossiness')) {
            throw new Error(`Validation failed: ${file} still uses KHR_materials_pbrSpecularGlossiness`)
        }
        const reqNodes = REQUIRED_NODES[file]
        if (reqNodes) {
            for (const nodeName of reqNodes) {
                if (!after.nodeNames.has(nodeName)) {
                    throw new Error(`Validation failed: ${file} missing required node "${nodeName}"`)
                }
            }
        }

        fs.copyFileSync(outTmp, srcPath)
        totalAfterBytes += after.bytes
        totalAfterTris += after.tris

        results.push({
            file,
            kbBefore: before.kb,
            kbAfter: after.kb,
            trisBefore: before.tris,
            trisAfter: after.tris,
            anims: after.anims,
            skins: after.skins
        })
        console.log(`[ok] ${file}: ${before.tris} -> ${after.tris} tris | ${before.kb} -> ${after.kb} KB`)
    }

    console.log('\n=== SUMMARY ===')
    console.log(`Files: ${files.length}`)
    console.log(`Total Size: ${Math.round(totalBeforeBytes / 1024)} KB -> ${Math.round(totalAfterBytes / 1024)} KB`)
    console.log(`Total Tris: ${totalBeforeTris} -> ${totalAfterTris}`)
    console.table(results.filter((r) => r.trisBefore > 3200 || r.kbBefore > 200))
} finally {
    fs.rmSync(TMP_DIR, { recursive: true, force: true })
}
