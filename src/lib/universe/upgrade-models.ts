import type { StageId } from '@/lib/game/types'
import type { GameBridgeState } from '@/lib/universe/game-bridge'

import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'

export type UpgradeMotionKind =
    | 'glb'
    | 'rotor-z'
    | 'arm-sweep'
    | 'counter-spin'
    | 'pump'
    | 'drill'
    | 'solar-track'
    | 'dish-sweep'
    | 'rover'
    | 'spin-y'
    | 'tangent-flight'
    | 'static-pulse'

export interface UpgradeModelSpec {
    id: string
    file: string
    stage: StageId
    placement: 'surface' | 'orbit'
    scale: number
    orbitRadius?: number
    orbitSpeed?: number
    motion: UpgradeMotionKind
}

export const UPGRADE_MODEL_MANIFEST: Record<string, UpgradeModelSpec> = {
    // =========================================================================
    // STAGE I — EARTH (radius 2.2)
    // =========================================================================
    'earth-watermills': {
        id: 'earth-watermills',
        file: 'earth-watermills__windmill-stylized.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'glb'
    },
    'earth-enclosure': {
        id: 'earth-enclosure',
        file: 'earth-enclosure__wood-fence.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.12,
        motion: 'static-pulse'
    },
    'earth-commons-guilds': {
        id: 'earth-commons-guilds',
        file: 'earth-commons-guilds__artisan-guildhall.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'earth-coal-mills': {
        id: 'earth-coal-mills',
        file: 'earth-coal-mills__smokestacks.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'earth-hydro-coops': {
        id: 'earth-hydro-coops',
        file: 'earth-hydro-coops__town-hall.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'earth-geothermal': {
        id: 'earth-geothermal',
        file: 'earth-geothermal__power-plant-level-2.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.16,
        motion: 'static-pulse'
    },
    'earth-shale': {
        id: 'earth-shale',
        file: 'earth-shale__oil-pump.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.13,
        motion: 'pump'
    },
    'earth-solar-coop': {
        id: 'earth-solar-coop',
        file: 'earth-solar-coop__solar-panel.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.13,
        motion: 'solar-track'
    },
    'earth-hvdc': {
        id: 'earth-hvdc',
        file: 'earth-hvdc__power-lines.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.14,
        motion: 'static-pulse'
    },
    'earth-layoffs': {
        id: 'earth-layoffs',
        file: 'earth-layoffs__automated-datacenter.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'earth-enclaves': {
        id: 'earth-enclaves',
        file: 'earth-enclaves__modular-bunker.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'earth-four-day': {
        id: 'earth-four-day',
        file: 'earth-four-day__k07-drone.glb',
        stage: 'earth',
        placement: 'orbit',
        scale: 0.14,
        orbitRadius: 2.52,
        orbitSpeed: 0.34,
        motion: 'glb'
    },
    'earth-democratic-grid': {
        id: 'earth-democratic-grid',
        file: 'earth-democratic-grid__wind-turbine.glb',
        stage: 'earth',
        placement: 'surface',
        scale: 0.17,
        motion: 'rotor-z'
    },

    // =========================================================================
    // STAGE II — MOON (radius 1.65)
    // =========================================================================
    'moon-regolith': {
        id: 'moon-regolith',
        file: 'moon-regolith__bulldozer.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.12,
        motion: 'rover'
    },
    'moon-he3-concession': {
        id: 'moon-he3-concession',
        file: 'moon-he3-concession__lunar-lander.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.14,
        motion: 'static-pulse'
    },
    'moon-debt-shifts': {
        id: 'moon-debt-shifts',
        file: 'moon-debt-shifts__drill.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.12,
        motion: 'drill'
    },
    'moon-toll-sats': {
        id: 'moon-toll-sats',
        file: 'moon-toll-sats__satellite-comms.glb',
        stage: 'moon',
        placement: 'orbit',
        scale: 0.14,
        orbitRadius: 2.02,
        orbitSpeed: 0.36,
        motion: 'arm-sweep'
    },
    'moon-commons': {
        id: 'moon-commons',
        file: 'moon-commons__moon-base.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.16,
        motion: 'static-pulse'
    },
    'moon-mass-driver': {
        id: 'moon-mass-driver',
        file: 'moon-mass-driver__railgun.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'moon-free-beam': {
        id: 'moon-free-beam',
        file: 'moon-free-beam__satellite-dish.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.14,
        motion: 'dish-sweep'
    },

    // =========================================================================
    // STAGE III — MARS (radius 1.95)
    // =========================================================================
    'mars-aquifers': {
        id: 'mars-aquifers',
        file: 'mars-aquifers__drill-retopo.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.14,
        motion: 'drill'
    },
    'mars-metered-o2': {
        id: 'mars-metered-o2',
        file: 'mars-metered-o2__chemical-tank.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.13,
        motion: 'static-pulse'
    },
    'mars-frontier-charter': {
        id: 'mars-frontier-charter',
        file: 'mars-frontier-charter__space-rover.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.13,
        motion: 'rover'
    },
    'mars-orbital-security': {
        id: 'mars-orbital-security',
        file: 'mars-orbital-security__defense-satellite.glb',
        stage: 'mars',
        placement: 'orbit',
        scale: 0.15,
        orbitRadius: 2.32,
        orbitSpeed: 0.32,
        motion: 'tangent-flight'
    },
    'mars-hydroponics': {
        id: 'mars-hydroponics',
        file: 'mars-hydroponics__nft-hydroponics-system.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.14,
        motion: 'static-pulse'
    },
    'mars-soletta': {
        id: 'mars-soletta',
        file: 'mars-soletta__solarpanel.glb',
        stage: 'mars',
        placement: 'orbit',
        scale: 0.16,
        orbitRadius: 2.46,
        orbitSpeed: 0.26,
        motion: 'glb'
    },
    'mars-councils': {
        id: 'mars-councils',
        file: 'mars-councils__mars-habitat.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.17,
        motion: 'static-pulse'
    },

    // =========================================================================
    // STAGE IV — SUN (radius 2.55)
    // =========================================================================
    'sun-collectors': {
        id: 'sun-collectors',
        file: 'sun-collectors__international-space-station.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.24,
        orbitRadius: 3.48,
        orbitSpeed: 0.22,
        motion: 'spin-y'
    },
    'sun-mercury-strip': {
        id: 'sun-mercury-strip',
        file: 'sun-mercury-strip__mercury.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.25,
        orbitRadius: 4.18,
        orbitSpeed: 0.16,
        motion: 'spin-y'
    },
    'sun-stellar-tolls': {
        id: 'sun-stellar-tolls',
        file: 'sun-stellar-tolls__space-station.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.24,
        orbitRadius: 3.72,
        orbitSpeed: 0.20,
        motion: 'spin-y'
    },
    'sun-weyland': {
        id: 'sun-weyland',
        file: 'sun-weyland__star-sparrow-modular-spaceship.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.22,
        orbitRadius: 3.96,
        orbitSpeed: 0.30,
        motion: 'glb'
    },
    'sun-dyson-commons': {
        id: 'sun-dyson-commons',
        file: 'sun-dyson-commons__dyson-collector.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.24,
        orbitRadius: 3.58,
        orbitSpeed: 0.24,
        motion: 'spin-y'
    },
    'sun-fabricators': {
        id: 'sun-fabricators',
        file: 'sun-fabricators__orbital-foundry.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.22,
        orbitRadius: 3.68,
        orbitSpeed: 0.25,
        motion: 'spin-y'
    },
    'sun-free-time': {
        id: 'sun-free-time',
        file: 'sun-free-time__oneill-habitat.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.25,
        orbitRadius: 4.08,
        orbitSpeed: 0.18,
        motion: 'spin-y'
    },

    // =========================================================================
    // STAGE V — BLACK HOLE / SAGITTARIUS A* (radius 1.5, camera 15.5)
    // =========================================================================
    'bh-siphon': {
        id: 'bh-siphon',
        file: 'bh-siphon__plasma-siphon.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.44,
        orbitRadius: 6.45,
        orbitSpeed: 0.28,
        motion: 'spin-y'
    },
    'bh-penrose-cartel': {
        id: 'bh-penrose-cartel',
        file: 'bh-penrose-cartel__penrose-refinery.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.46,
        orbitRadius: 6.85,
        orbitSpeed: 0.25,
        motion: 'spin-y'
    },
    'bh-debt-engine': {
        id: 'bh-debt-engine',
        file: 'bh-debt-engine__basic-rocket-engine.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.42,
        orbitRadius: 7.20,
        orbitSpeed: 0.32,
        motion: 'tangent-flight'
    },
    'bh-dynasties': {
        id: 'bh-dynasties',
        file: 'bh-dynasties__orbital-citadel.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.48,
        orbitRadius: 7.60,
        orbitSpeed: 0.18,
        motion: 'spin-y'
    },
    'bh-penrose-commons': {
        id: 'bh-penrose-commons',
        file: 'bh-penrose-commons__laser-interferometer-space-antenna-lisa-.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.48,
        orbitRadius: 6.65,
        orbitSpeed: 0.21,
        motion: 'spin-y'
    },
    'bh-solidarity-relays': {
        id: 'bh-solidarity-relays',
        file: 'bh-solidarity-relays__tracking-and-data-relay-satellites-tdrs-.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.46,
        orbitRadius: 7.95,
        orbitSpeed: 0.24,
        motion: 'dish-sweep'
    },
    'bh-universal-commons': {
        id: 'bh-universal-commons',
        file: 'bh-universal-commons__stargate.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.54,
        orbitRadius: 8.35,
        orbitSpeed: 0.17,
        motion: 'spin-y'
    }
}

export interface StageMounts {
    earthSurface: THREE.Group
    earthOrbit: THREE.Group
    moonSurface: THREE.Group
    moonOrbit: THREE.Group
    marsSurface: THREE.Group
    marsOrbit: THREE.Group
    sunOrbit: THREE.Group
    blackholeOrbit: THREE.Group
}

export interface UpgradeModelsLayer {
    update: (dt: number, simTime: number, bridge: GameBridgeState) => void
    dispose: () => void
}

interface CachedTemplate {
    scene: THREE.Object3D
    animations: Array<THREE.AnimationClip>
    normScale: number
    normOffset: THREE.Vector3
    hasSkins: boolean
}

interface ActiveInstance {
    spec: UpgradeModelSpec
    copyIdx: number
    mount: THREE.Group
    root: THREE.Group
    animGroup: THREE.Group
    mixer: THREE.AnimationMixer | null
    spawnAge: number
    phase: number
    baseAngle: number
    orbitRadius: number
    orbitTilt: number
    bladeNode: THREE.Object3D | null
    armNode: THREE.Object3D | null
    frameNode: THREE.Object3D | null
    sphereNode: THREE.Object3D | null
}

const BODY_RADII: Partial<Record<StageId, number>> = {
    earth: 2.2,
    moon: 1.65,
    mars: 1.95
}

const SPAWN_DURATION = 0.55
const GOLDEN_ANGLE = 2.39996323
const UP_VEC = new THREE.Vector3(0, 1, 0)

// Verified inland [u, v] coordinates sampled from public/textures/planets/earth.jpg (excludes oceans, seas, Antarctica, and polar ice)
const EARTH_LAND_UVS: ReadonlyArray<readonly [number, number]> = [
    [0.5674, 0.2559], [0.9111, 0.6855], [0.3135, 0.6543], [0.1650, 0.2559],
    [0.5596, 0.6699], [0.8252, 0.3262], [0.4736, 0.4512], [0.6260, 0.4668],
    [0.7002, 0.3105], [0.2939, 0.4590], [0.3018, 0.2402], [0.3916, 0.5371],
    [0.8486, 0.1543], [0.8174, 0.4980], [0.0635, 0.1465], [0.5479, 0.5137],
    [0.2197, 0.3809], [0.6729, 0.1621], [0.8252, 0.6543], [0.5361, 0.3809],
    [0.6260, 0.3418], [0.4854, 0.2793], [0.7666, 0.2402], [0.7705, 0.3965],
    [0.6025, 0.5762], [0.3018, 0.7715], [0.3330, 0.5449], [0.5361, 0.1543],
    [0.8760, 0.5996], [0.7158, 0.4121], [0.2354, 0.2793], [0.5791, 0.4355],
    [0.3643, 0.6230], [0.8604, 0.2480], [0.6533, 0.2559], [0.2158, 0.1934],
    [0.4658, 0.3652], [0.5791, 0.3496], [0.7510, 0.3184], [0.1416, 0.1777],
    [0.5166, 0.4512], [0.7080, 0.2324], [0.5439, 0.5918], [0.2939, 0.5371],
    [0.6104, 0.2012], [0.1924, 0.3184], [0.7510, 0.1621], [0.5205, 0.2246]
]

// Precompute deterministic per-stage slot order so Fibonacci surface points never collide
const STAGE_ORDER_INDEX: Record<string, number> = {}
const STAGE_TOTAL_SURFACE_SLOTS: Partial<Record<StageId, number>> = {}
const stageUpgradeCounters: Record<StageId, number> = {
    earth: 0,
    moon: 0,
    mars: 0,
    sun: 0,
    blackhole: 0
}
const stageSurfaceCounters: Record<StageId, number> = {
    earth: 0,
    moon: 0,
    mars: 0,
    sun: 0,
    blackhole: 0
}

for (const spec of Object.values(UPGRADE_MODEL_MANIFEST)) {
    if (spec.placement === 'surface') {
        STAGE_ORDER_INDEX[spec.id] = stageSurfaceCounters[spec.stage]
        stageSurfaceCounters[spec.stage] += 1
    } else {
        STAGE_ORDER_INDEX[spec.id] = stageUpgradeCounters[spec.stage]
        stageUpgradeCounters[spec.stage] += 1
    }
}

for (const stage of ['earth', 'moon', 'mars'] as const) {
    STAGE_TOTAL_SURFACE_SLOTS[stage] = Math.max(4, stageSurfaceCounters[stage] * 4)
}

const ownedToVisibleCount = (owned: number): number => {
    if (owned <= 0) return 0
    if (owned === 1) return 1
    if (owned === 2) return 2
    if (owned <= 4) return 3
    return 4
}

const backOut = (t: number): number => {
    const c1 = 1.70158
    const c3 = c1 + 1
    const tm1 = t - 1
    return 1 + c3 * tm1 * tm1 * tm1 + c1 * tm1 * tm1
}

const sanitizeMaterial = (mat: THREE.Material): void => {
    if (mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0) {
        mat.transmission = 0
        mat.transparent = true
    }
    if (mat instanceof THREE.MeshStandardMaterial) {
        mat.metalness = Math.min(mat.metalness, 0.62)
        mat.roughness = Math.max(mat.roughness, 0.30)
        mat.needsUpdate = true
    }
}

const disposeObjectResources = (root: THREE.Object3D): void => {
    const disposedTextures = new Set<THREE.Texture>()
    root.traverse(child => {
        if (!(child instanceof THREE.Mesh)) return
        child.geometry.dispose()
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        for (const mat of mats) {
            if (!mat) continue
            for (const val of Object.values(mat)) {
                if (val instanceof THREE.Texture && !disposedTextures.has(val)) {
                    disposedTextures.add(val)
                    val.dispose()
                }
            }
            mat.dispose()
        }
    })
}

export const createUpgradeModelsLayer = (mounts: StageMounts): UpgradeModelsLayer => {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)

    const templates = new Map<string, CachedTemplate>()
    const loading = new Set<string>()
    const failed = new Set<string>()
    const instancesByUpgrade = new Map<string, Array<ActiveInstance>>()
    let disposed = false

    // Scratch math objects (zero per-frame allocations)
    const scratchNormal = new THREE.Vector3()
    const scratchAlign = new THREE.Quaternion()
    const scratchYaw = new THREE.Quaternion()
    const scratchTarget = new THREE.Vector3()
    const scratchVel = new THREE.Vector3()
    const scratchMat = new THREE.Matrix4()
    const scratchPos = new THREE.Vector3()
    const scratchQuat = new THREE.Quaternion()
    const scratchScale = new THREE.Vector3()
    const scratchEuler = new THREE.Euler()

    // Lightweight real-3D InstancedMesh swarms (1 draw call each)
    interface SwarmTemplate {
        geometry: THREE.BufferGeometry
        material: THREE.Material
    }
    interface SwarmBinding {
        mesh: THREE.InstancedMesh
        mount: THREE.Group
        maxCount: number
        baseRadius: number
        radiusSpan: number
        scale: number
        speed: number
        spreadTilt: number
    }

    const swarmTemplates = new Map<string, SwarmTemplate>()
    const swarmLoading = new Set<string>()
    const swarmFailed = new Set<string>()
    const swarmBindings: Array<SwarmBinding> = []

    const loadSwarmTemplate = (file: string, onReady: (tpl: SwarmTemplate) => void): void => {
        const existing = swarmTemplates.get(file)
        if (existing) {
            onReady(existing)
            return
        }
        if (swarmLoading.has(file) || swarmFailed.has(file)) return
        swarmLoading.add(file)

        const startLoad = async (): Promise<void> => {
            try {
                await MeshoptDecoder.ready
                const gltf = await loader.loadAsync(`/models/upgrades/${file}`)
                if (disposed) {
                    disposeObjectResources(gltf.scene)
                    return
                }

                let firstMesh: THREE.Mesh | null = null
                gltf.scene.traverse(child => {
                    if (!firstMesh && child instanceof THREE.Mesh) {
                        firstMesh = child
                    }
                })
                if (!firstMesh) {
                    disposeObjectResources(gltf.scene)
                    swarmFailed.add(file)
                    return
                }

                const mesh = firstMesh as THREE.Mesh
                gltf.scene.updateMatrixWorld(true)
                const box = new THREE.Box3().setFromObject(mesh)
                const size = new THREE.Vector3()
                const center = new THREE.Vector3()
                box.getSize(size)
                box.getCenter(center)
                const normScale = 1 / Math.max(size.x, size.y, size.z, 1e-4)

                const geom = mesh.geometry.clone()
                geom.applyMatrix4(mesh.matrixWorld)
                geom.translate(-center.x, -center.y, -center.z)
                geom.scale(normScale, normScale, normScale)

                const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
                const mat = rawMat ? rawMat.clone() : new THREE.MeshStandardMaterial({ color: 0xf5d48a })
                sanitizeMaterial(mat)

                disposeObjectResources(gltf.scene)

                const tpl: SwarmTemplate = { geometry: geom, material: mat }
                swarmTemplates.set(file, tpl)
                onReady(tpl)
            }
            catch {
                swarmFailed.add(file)
            }
            finally {
                swarmLoading.delete(file)
            }
        }

        void startLoad()
    }

    let earthRelaySwarm: SwarmBinding | null = null
    let moonRelaySwarm: SwarmBinding | null = null
    let sunDysonSwarm: SwarmBinding | null = null

    const ensureSwarmBinding = (
        file: string,
        mount: THREE.Group,
        maxCount: number,
        baseRadius: number,
        radiusSpan: number,
        scale: number,
        speed: number,
        spreadTilt: number,
        assign: (b: SwarmBinding) => void
    ): void => {
        loadSwarmTemplate(file, tpl => {
            if (disposed) return
            const instMesh = new THREE.InstancedMesh(tpl.geometry, tpl.material, maxCount)
            instMesh.count = 0
            mount.add(instMesh)
            const binding: SwarmBinding = {
                mesh: instMesh,
                mount,
                maxCount,
                baseRadius,
                radiusSpan,
                scale,
                speed,
                spreadTilt
            }
            swarmBindings.push(binding)
            assign(binding)
        })
    }

    const updateSwarmBinding = (binding: SwarmBinding, count: number, simTime: number): void => {
        const clamped = Math.min(binding.maxCount, Math.max(0, count))
        binding.mesh.count = clamped
        for (let i = 0; i < clamped; i++) {
            const frac = i / Math.max(1, binding.maxCount)
            const orbitR = binding.baseRadius + ((i % 5) / 4) * binding.radiusSpan
            const angle = i * GOLDEN_ANGLE + simTime * (binding.speed + (i % 3) * 0.03)
            const inc = (frac - 0.5) * binding.spreadTilt * Math.PI
            const x = Math.cos(angle) * orbitR
            const z = Math.sin(angle) * orbitR * Math.cos(inc)
            const y = Math.sin(angle) * orbitR * Math.sin(inc)

            scratchPos.set(x, y, z)
            scratchEuler.set(inc, -angle, simTime * 0.4 + i)
            scratchQuat.setFromEuler(scratchEuler)
            scratchScale.setScalar(binding.scale)
            scratchMat.compose(scratchPos, scratchQuat, scratchScale)
            binding.mesh.setMatrixAt(i, scratchMat)
        }
        if (clamped > 0) {
            binding.mesh.instanceMatrix.needsUpdate = true
        }
    }

    const getSurfaceMount = (stage: StageId): THREE.Group => {
        if (stage === 'earth') return mounts.earthSurface
        if (stage === 'moon') return mounts.moonSurface
        return mounts.marsSurface
    }

    const getOrbitMount = (stage: StageId): THREE.Group => {
        if (stage === 'earth') return mounts.earthOrbit
        if (stage === 'moon') return mounts.moonOrbit
        if (stage === 'mars') return mounts.marsOrbit
        if (stage === 'sun') return mounts.sunOrbit
        return mounts.blackholeOrbit
    }

    const loadTemplate = (spec: UpgradeModelSpec): void => {
        if (templates.has(spec.id) || loading.has(spec.id) || failed.has(spec.id)) return
        loading.add(spec.id)

        const url = `/models/upgrades/${spec.file}`
        const startLoad = async (): Promise<void> => {
            try {
                await MeshoptDecoder.ready
                const gltf = await loader.loadAsync(url)

                if (disposed) {
                    disposeObjectResources(gltf.scene)
                    return
                }

                let hasSkins = false
                gltf.scene.traverse(child => {
                    if (child instanceof THREE.SkinnedMesh) {
                        hasSkins = true
                    }
                    if (child instanceof THREE.Mesh) {
                        const mats = Array.isArray(child.material) ? child.material : [child.material]
                        for (const mat of mats) {
                            if (mat) sanitizeMaterial(mat)
                        }
                    }
                })

                gltf.scene.updateMatrixWorld(true)
                const box = new THREE.Box3().setFromObject(gltf.scene)
                const size = new THREE.Vector3()
                const center = new THREE.Vector3()
                box.getSize(size)
                box.getCenter(center)

                const maxDim = Math.max(size.x, size.y, size.z, 1e-4)
                const normScale = 1 / maxDim
                const normOffset = spec.placement === 'surface'
                    ? new THREE.Vector3(-center.x * normScale, -box.min.y * normScale, -center.z * normScale)
                    : new THREE.Vector3(-center.x * normScale, -center.y * normScale, -center.z * normScale)

                templates.set(spec.id, {
                    scene: gltf.scene,
                    animations: gltf.animations,
                    normScale,
                    normOffset,
                    hasSkins
                })
            }
            catch {
                failed.add(spec.id)
            }
            finally {
                loading.delete(spec.id)
            }
        }

        void startLoad()
    }

    const spawnInstance = (spec: UpgradeModelSpec, template: CachedTemplate, copyIdx: number): ActiveInstance => {
        const root = new THREE.Group()
        const animGroup = new THREE.Group()
        const normGroup = new THREE.Group()

        const cloned = template.hasSkins
            ? SkeletonUtils.clone(template.scene)
            : template.scene.clone(true)

        normGroup.scale.setScalar(template.normScale)
        normGroup.position.copy(template.normOffset)
        normGroup.add(cloned)
        animGroup.add(normGroup)
        root.add(animGroup)
        root.scale.setScalar(0.001)

        const orderIdx = STAGE_ORDER_INDEX[spec.id] ?? 0
        const slotIdx = orderIdx * 4 + copyIdx
        const mount = spec.placement === 'surface'
            ? getSurfaceMount(spec.stage)
            : getOrbitMount(spec.stage)

        if (spec.placement === 'surface') {
            const bodyRadius = BODY_RADII[spec.stage] ?? 2

            if (spec.stage === 'earth') {
                const landIdx = (copyIdx * stageSurfaceCounters.earth + orderIdx) % EARTH_LAND_UVS.length
                const [u, v] = EARTH_LAND_UVS[landIdx]
                const phi = u * Math.PI * 2
                const theta = v * Math.PI
                const sinTheta = Math.sin(theta)

                scratchNormal.set(
                    -Math.cos(phi) * sinTheta,
                    Math.cos(theta),
                    Math.sin(phi) * sinTheta
                ).normalize()
            } else {
                const totalSlots = STAGE_TOTAL_SURFACE_SLOTS[spec.stage] ?? 28
                const frac = (slotIdx + 0.5) / totalSlots
                const y = 0.78 - frac * 1.56
                const rXZ = Math.sqrt(Math.max(0, 1 - y * y))
                const phi = slotIdx * GOLDEN_ANGLE

                scratchNormal.set(Math.cos(phi) * rXZ, y, Math.sin(phi) * rXZ).normalize()
            }

            root.position.copy(scratchNormal).multiplyScalar(bodyRadius * 0.985)

            scratchAlign.setFromUnitVectors(UP_VEC, scratchNormal)
            scratchYaw.setFromAxisAngle(UP_VEC, (slotIdx * 1.6180339) % (Math.PI * 2))
            root.quaternion.copy(scratchAlign).multiply(scratchYaw)
        }

        let mixer: THREE.AnimationMixer | null = null
        if (spec.motion === 'glb' && template.animations.length > 0) {
            mixer = new THREE.AnimationMixer(cloned)
            const action = mixer.clipAction(template.animations[0])
            action.play()
            mixer.update(copyIdx * 0.7)
        }

        const bladeNode = spec.motion === 'rotor-z' ? (cloned.getObjectByName('Windturbine Blades_1') ?? null) : null
        const armNode = spec.motion === 'arm-sweep' ? (cloned.getObjectByName('Arm') ?? null) : null
        const frameNode = spec.motion === 'counter-spin' ? (cloned.getObjectByName('Frame') ?? null) : null
        const sphereNode = spec.motion === 'counter-spin' ? (cloned.getObjectByName('Sphere') ?? null) : null

        mount.add(root)

        const baseAngle = slotIdx * GOLDEN_ANGLE
        const orbitRadius = (spec.orbitRadius ?? 3) + copyIdx * 0.14
        const maxTilt = spec.stage === 'blackhole' ? 0.42 : 0.55
        const orbitTilt = ((copyIdx - 1.5) / 3) * maxTilt + ((orderIdx % 3) - 1) * 0.16

        return {
            spec,
            copyIdx,
            mount,
            root,
            animGroup,
            mixer,
            spawnAge: 0,
            phase: slotIdx * 1.13,
            baseAngle,
            orbitRadius,
            orbitTilt,
            bladeNode,
            armNode,
            frameNode,
            sphereNode
        }
    }

    const removeInstance = (inst: ActiveInstance): void => {
        inst.mixer?.stopAllAction()
        inst.mount.remove(inst.root)
    }

    const update = (dt: number, simTime: number, bridge: GameBridgeState): void => {
        if (disposed) return

        // 1. Sync visible instances with bridge.upgradeCounts
        for (const spec of Object.values(UPGRADE_MODEL_MANIFEST)) {
            const owned = bridge.upgradeCounts[spec.id] ?? 0
            const targetCount = ownedToVisibleCount(owned)
            const list = instancesByUpgrade.get(spec.id)

            if (targetCount === 0) {
                if (list && list.length > 0) {
                    for (const inst of list) removeInstance(inst)
                    list.length = 0
                }
                continue
            }

            const template = templates.get(spec.id)
            if (!template) {
                loadTemplate(spec)
                continue
            }

            let activeList = list
            if (!activeList) {
                activeList = []
                instancesByUpgrade.set(spec.id, activeList)
            }

            while (activeList.length > targetCount) {
                const removed = activeList.pop()
                if (removed) removeInstance(removed)
            }

            while (activeList.length < targetCount) {
                activeList.push(spawnInstance(spec, template, activeList.length))
            }
        }

        // 2. Update transforms, spawn pop-in, click pulse, and animations
        for (const list of instancesByUpgrade.values()) {
            for (const inst of list) {
                if (inst.spawnAge < SPAWN_DURATION) {
                    inst.spawnAge = Math.min(SPAWN_DURATION, inst.spawnAge + dt)
                }

                const spawnT = inst.spawnAge / SPAWN_DURATION
                const popScale = spawnT >= 1 ? 1 : backOut(spawnT)
                const isViewed = inst.spec.stage === bridge.viewedStage
                const pulseScale = isViewed ? 1 + 0.085 * bridge.clickPulse : 1
                inst.root.scale.setScalar(inst.spec.scale * popScale * pulseScale)

                if (inst.spec.placement === 'orbit') {
                    const speed = inst.spec.orbitSpeed ?? 0.25
                    const angle = inst.baseAngle + simTime * speed
                    const cosInc = Math.cos(inst.orbitTilt)
                    const sinInc = Math.sin(inst.orbitTilt)
                    const r = inst.orbitRadius

                    const x = Math.cos(angle) * r
                    const z = Math.sin(angle) * r * cosInc
                    const y = Math.sin(angle) * r * sinInc
                    inst.root.position.set(x, y, z)

                    if (inst.spec.motion === 'tangent-flight' || inst.spec.motion === 'glb') {
                        scratchVel.set(-Math.sin(angle), Math.cos(angle) * sinInc, Math.cos(angle) * cosInc).normalize()
                        scratchTarget.copy(inst.root.position).add(scratchVel)
                        inst.root.lookAt(scratchTarget)
                    }
                }

                if (!isViewed) continue

                if (inst.mixer) {
                    inst.mixer.update(dt)
                }

                const ag = inst.animGroup
                switch (inst.spec.motion) {
                    case 'rotor-z':
                        if (inst.bladeNode) inst.bladeNode.rotation.z -= dt * 3.2
                        break
                    case 'arm-sweep':
                        if (inst.armNode) inst.armNode.rotation.y = Math.sin(simTime * 0.9 + inst.phase) * 0.65
                        break
                    case 'counter-spin':
                        if (inst.frameNode) inst.frameNode.rotation.z += dt * 0.45
                        if (inst.sphereNode) inst.sphereNode.rotation.z -= dt * 0.65
                        break
                    case 'pump':
                        ag.rotation.x = Math.sin(simTime * 2.2 + inst.phase) * 0.16
                        break
                    case 'drill':
                        ag.rotation.y += dt * 4.5
                        ag.position.y = Math.sin(simTime * 12 + inst.phase) * 0.015
                        break
                    case 'solar-track':
                        ag.rotation.y = Math.sin(simTime * 0.45 + inst.phase) * 0.45
                        break
                    case 'dish-sweep':
                        ag.rotation.y = Math.sin(simTime * 0.75 + inst.phase) * 0.7
                        break
                    case 'rover':
                        ag.position.x = Math.sin(simTime * 0.8 + inst.phase) * 0.06
                        ag.position.z = Math.cos(simTime * 0.8 + inst.phase) * 0.04
                        ag.rotation.y = simTime * 0.8 + inst.phase
                        break
                    case 'spin-y':
                        ag.rotation.y += dt * 0.55
                        break
                    case 'static-pulse':
                        ag.position.y = Math.sin(simTime * 1.4 + inst.phase) * 0.01
                        break
                    case 'glb':
                    case 'tangent-flight':
                        break
                }
            }
        }

        // 3. Update real-3D InstancedMesh background swarms
        const earthCount = bridge.structureCounts.earth ?? 0
        if (earthCount > 0) {
            if (!earthRelaySwarm) {
                ensureSwarmBinding('swarm__micro-relay-sat.glb', mounts.earthOrbit, 18, 2.65, 0.40, 0.08, 0.28, 0.75, b => {
                    earthRelaySwarm = b
                })
            } else {
                updateSwarmBinding(earthRelaySwarm, earthCount, simTime)
            }
        } else if (earthRelaySwarm) {
            earthRelaySwarm.mesh.count = 0
        }

        const moonCount = bridge.structureCounts.moon ?? 0
        if (moonCount > 0) {
            if (!moonRelaySwarm) {
                ensureSwarmBinding('swarm__micro-relay-sat.glb', mounts.moonOrbit, 12, 2.08, 0.27, 0.075, 0.34, 0.65, b => {
                    moonRelaySwarm = b
                })
            } else {
                updateSwarmBinding(moonRelaySwarm, moonCount, simTime)
            }
        } else if (moonRelaySwarm) {
            moonRelaySwarm.mesh.count = 0
        }

        const sunCount = bridge.structureCounts.sun ?? 0
        if (sunCount > 0) {
            if (!sunDysonSwarm) {
                ensureSwarmBinding('swarm__dyson-mirror-unit.glb', mounts.sunOrbit, 48, 3.22, 0.63, 0.095, 0.20, 0.95, b => {
                    sunDysonSwarm = b
                })
            } else {
                updateSwarmBinding(sunDysonSwarm, sunCount * 3, simTime)
            }
        } else if (sunDysonSwarm) {
            sunDysonSwarm.mesh.count = 0
        }
    }

    const dispose = (): void => {
        disposed = true
        for (const list of instancesByUpgrade.values()) {
            for (const inst of list) removeInstance(inst)
        }
        instancesByUpgrade.clear()
        for (const template of templates.values()) {
            disposeObjectResources(template.scene)
        }
        templates.clear()
        for (const b of swarmBindings) {
            b.mount.remove(b.mesh)
        }
        swarmBindings.length = 0
        for (const tpl of swarmTemplates.values()) {
            tpl.geometry.dispose()
            const mats = Array.isArray(tpl.material) ? tpl.material : [tpl.material]
            for (const m of mats) {
                for (const val of Object.values(m)) {
                    if (val instanceof THREE.Texture) val.dispose()
                }
                m.dispose()
            }
        }
        swarmTemplates.clear()
        swarmLoading.clear()
        swarmFailed.clear()
        loading.clear()
        failed.clear()
    }

    return { update, dispose }
}
