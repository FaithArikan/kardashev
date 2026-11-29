import type { StageId } from '@/lib/game/types'
import type { GameBridgeState } from '@/lib/universe/game-bridge'

import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetUrl } from '@/lib/utils'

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
    // Earth (r = 2.2)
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
        scale: 0.11,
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

    // Moon (r = 1.65)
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
        scale: 0.11,
        orbitRadius: 2.02,
        orbitSpeed: 0.36,
        motion: 'arm-sweep'
    },
    'moon-commons': {
        id: 'moon-commons',
        file: 'moon-commons__moon-base.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },
    'moon-mass-driver': {
        id: 'moon-mass-driver',
        file: 'moon-mass-driver__railgun.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.14,
        motion: 'static-pulse'
    },
    'moon-free-beam': {
        id: 'moon-free-beam',
        file: 'moon-free-beam__satellite-dish.glb',
        stage: 'moon',
        placement: 'surface',
        scale: 0.13,
        motion: 'dish-sweep'
    },

    // Mars (r = 1.95)
    'mars-aquifers': {
        id: 'mars-aquifers',
        file: 'mars-aquifers__drill-retopo.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.13,
        motion: 'drill'
    },
    'mars-metered-o2': {
        id: 'mars-metered-o2',
        file: 'mars-metered-o2__chemical-tank.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.12,
        motion: 'static-pulse'
    },
    'mars-frontier-charter': {
        id: 'mars-frontier-charter',
        file: 'mars-frontier-charter__space-rover.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.12,
        motion: 'rover'
    },
    'mars-orbital-security': {
        id: 'mars-orbital-security',
        file: 'mars-orbital-security__defense-satellite.glb',
        stage: 'mars',
        placement: 'orbit',
        scale: 0.095,
        orbitRadius: 2.34,
        orbitSpeed: 0.32,
        motion: 'tangent-flight'
    },
    'mars-hydroponics': {
        id: 'mars-hydroponics',
        file: 'mars-hydroponics__nft-hydroponics-system.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.13,
        motion: 'static-pulse'
    },
    'mars-soletta': {
        id: 'mars-soletta',
        file: 'mars-soletta__solarpanel.glb',
        stage: 'mars',
        placement: 'orbit',
        scale: 0.10,
        orbitRadius: 2.48,
        orbitSpeed: 0.26,
        motion: 'glb'
    },
    'mars-councils': {
        id: 'mars-councils',
        file: 'mars-councils__mars-habitat.glb',
        stage: 'mars',
        placement: 'surface',
        scale: 0.15,
        motion: 'static-pulse'
    },

    // Sun (r = 2.55)
    'sun-collectors': {
        id: 'sun-collectors',
        file: 'sun-collectors__international-space-station.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.14,
        orbitRadius: 3.48,
        orbitSpeed: 0.22,
        motion: 'spin-y'
    },
    'sun-mercury-strip': {
        id: 'sun-mercury-strip',
        file: 'sun-mercury-strip__mercury.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.15,
        orbitRadius: 4.18,
        orbitSpeed: 0.16,
        motion: 'spin-y'
    },
    'sun-stellar-tolls': {
        id: 'sun-stellar-tolls',
        file: 'sun-stellar-tolls__space-station.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.14,
        orbitRadius: 3.72,
        orbitSpeed: 0.20,
        motion: 'spin-y'
    },
    'sun-weyland': {
        id: 'sun-weyland',
        file: 'sun-weyland__star-sparrow-modular-spaceship.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.13,
        orbitRadius: 3.96,
        orbitSpeed: 0.30,
        motion: 'glb'
    },
    'sun-dyson-commons': {
        id: 'sun-dyson-commons',
        file: 'sun-dyson-commons__dyson-collector.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.14,
        orbitRadius: 3.58,
        orbitSpeed: 0.24,
        motion: 'spin-y'
    },
    'sun-fabricators': {
        id: 'sun-fabricators',
        file: 'sun-fabricators__orbital-foundry.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.13,
        orbitRadius: 3.68,
        orbitSpeed: 0.25,
        motion: 'spin-y'
    },
    'sun-free-time': {
        id: 'sun-free-time',
        file: 'sun-free-time__oneill-habitat.glb',
        stage: 'sun',
        placement: 'orbit',
        scale: 0.15,
        orbitRadius: 4.08,
        orbitSpeed: 0.18,
        motion: 'spin-y'
    },

    // Sagittarius A* (r = 1.5)
    'bh-siphon': {
        id: 'bh-siphon',
        file: 'bh-siphon__plasma-siphon.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.24,
        orbitRadius: 6.45,
        orbitSpeed: 0.28,
        motion: 'spin-y'
    },
    'bh-penrose-cartel': {
        id: 'bh-penrose-cartel',
        file: 'bh-penrose-cartel__penrose-refinery.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.25,
        orbitRadius: 6.85,
        orbitSpeed: 0.25,
        motion: 'spin-y'
    },
    'bh-debt-engine': {
        id: 'bh-debt-engine',
        file: 'bh-debt-engine__basic-rocket-engine.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.23,
        orbitRadius: 7.20,
        orbitSpeed: 0.32,
        motion: 'tangent-flight'
    },
    'bh-dynasties': {
        id: 'bh-dynasties',
        file: 'bh-dynasties__orbital-citadel.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.26,
        orbitRadius: 7.60,
        orbitSpeed: 0.18,
        motion: 'spin-y'
    },
    'bh-penrose-commons': {
        id: 'bh-penrose-commons',
        file: 'bh-penrose-commons__laser-interferometer-space-antenna-lisa-.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.26,
        orbitRadius: 6.65,
        orbitSpeed: 0.21,
        motion: 'spin-y'
    },
    'bh-solidarity-relays': {
        id: 'bh-solidarity-relays',
        file: 'bh-solidarity-relays__tracking-and-data-relay-satellites-tdrs-.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.25,
        orbitRadius: 7.95,
        orbitSpeed: 0.24,
        motion: 'dish-sweep'
    },
    'bh-universal-commons': {
        id: 'bh-universal-commons',
        file: 'bh-universal-commons__stargate.glb',
        stage: 'blackhole',
        placement: 'orbit',
        scale: 0.30,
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

interface BakedPart {
    geometry: THREE.BufferGeometry
    material: THREE.Material
}

interface InstancedTemplate {
    parts: Array<BakedPart>
}

interface UpgradeBatch {
    spec: UpgradeModelSpec
    template: InstancedTemplate
    mount: THREE.Group
    meshes: Array<THREE.InstancedMesh>
    capacity: number
    count: number
    // Flat typed arrays for zero-allocation per-frame transforms
    posX: Float32Array
    posY: Float32Array
    posZ: Float32Array
    quatX: Float32Array
    quatY: Float32Array
    quatZ: Float32Array
    quatW: Float32Array
    baseAngle: Float32Array
    orbitRadius: Float32Array
    orbitSpeed: Float32Array
    cosInc: Float32Array
    sinInc: Float32Array
    phase: Float32Array
    spawnAge: Float32Array
    settled: boolean
    lastPulseActive: boolean
}

interface ShellSwarmSpec {
    file: string
    maxTotal: number
    baseRadius: number
    radiusSpan: number
    scale: number
    speed: number
    spreadTilt: number
    countMultiplier: number
}

interface ShellSwarmBinding {
    stage: StageId
    mount: THREE.Group
    shells: Array<{ group: THREE.Group; mesh: THREE.InstancedMesh; speed: number }>
    maxTotal: number
    lastCount: number
}

const ALL_SPECS: ReadonlyArray<UpgradeModelSpec> = Object.values(UPGRADE_MODEL_MANIFEST)

const SPECS_BY_STAGE: Record<StageId, Array<UpgradeModelSpec>> = {
    earth: [],
    moon: [],
    mars: [],
    sun: [],
    blackhole: []
}

for (const spec of ALL_SPECS) {
    SPECS_BY_STAGE[spec.stage].push(spec)
}

const BODY_RADII: Partial<Record<StageId, number>> = {
    earth: 2.2,
    moon: 1.65,
    mars: 1.95
}

// Orbital swarm shells per stage (static instance matrices, rotated via parent group)
const STAGE_SWARM_SPECS: Record<StageId, ShellSwarmSpec> = {
    earth: {
        file: 'swarm__micro-relay-sat.glb',
        maxTotal: 180,
        baseRadius: 2.62,
        radiusSpan: 0.65,
        scale: 0.062,
        speed: 0.24,
        spreadTilt: 0.78,
        countMultiplier: 1
    },
    moon: {
        file: 'swarm__micro-relay-sat.glb',
        maxTotal: 150,
        baseRadius: 2.04,
        radiusSpan: 0.45,
        scale: 0.056,
        speed: 0.28,
        spreadTilt: 0.68,
        countMultiplier: 1
    },
    mars: {
        file: 'swarm__micro-relay-sat.glb',
        maxTotal: 180,
        baseRadius: 2.38,
        radiusSpan: 0.58,
        scale: 0.058,
        speed: 0.25,
        spreadTilt: 0.72,
        countMultiplier: 1
    },
    sun: {
        file: 'swarm__dyson-mirror-unit.glb',
        maxTotal: 360,
        baseRadius: 3.18,
        radiusSpan: 1.15,
        scale: 0.068,
        speed: 0.18,
        spreadTilt: 0.95,
        countMultiplier: 2
    },
    blackhole: {
        file: 'swarm__dyson-mirror-unit.glb',
        maxTotal: 360,
        baseRadius: 6.15,
        radiusSpan: 2.85,
        scale: 0.135,
        speed: 0.19,
        spreadTilt: 0.52,
        countMultiplier: 2
    }
}

const SPAWN_DURATION = 0.55
const GOLDEN_ANGLE = 2.39996323
const UP_VEC = new THREE.Vector3(0, 1, 0)

const MAX_3D_SURFACE_PER_UPGRADE = 64
const MAX_3D_ORBIT_PER_UPGRADE = 96

// Inland [u, v] points sampled from earth.jpg (excluding oceans and poles)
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

// Precompute deterministic per-stage slot order so surface/orbit points never collide
const STAGE_ORDER_INDEX: Record<string, number> = {}
const stageOrbitCounters: Record<StageId, number> = {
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

for (const spec of ALL_SPECS) {
    if (spec.placement === 'surface') {
        STAGE_ORDER_INDEX[spec.id] = stageSurfaceCounters[spec.stage]
        stageSurfaceCounters[spec.stage] += 1
    } else {
        STAGE_ORDER_INDEX[spec.id] = stageOrbitCounters[spec.stage]
        stageOrbitCounters[spec.stage] += 1
    }
}

// Van der Corput base-2 radical inverse for progressive gap-free sphere coverage at any N
const radicalInverse2 = (n: number): number => {
    let bits = n
    let inv = 0.5
    let res = 0
    while (bits > 0) {
        if ((bits & 1) !== 0) res += inv
        bits >>= 1
        inv *= 0.5
    }
    return res
}

const ownedToHeroCount = (owned: number, placement: 'surface' | 'orbit'): number => {
    if (owned <= 0) return 0
    const linearLimit = placement === 'surface' ? 32 : 48
    const maxCap = placement === 'surface' ? MAX_3D_SURFACE_PER_UPGRADE : MAX_3D_ORBIT_PER_UPGRADE
    if (owned <= linearLimit) return owned
    const extra = Math.floor(Math.log2(owned - linearLimit + 1) * 4.5)
    return Math.min(maxCap, linearLimit + extra)
}

const ownedToSwarmCount = (totalOwned: number, multiplier: number, maxTotal: number): number => {
    if (totalOwned <= 0) return 0
    const scaled = totalOwned * multiplier
    const linearLimit = Math.floor(maxTotal * 0.45)
    if (scaled <= linearLimit) return scaled
    const extra = Math.floor(Math.log2(scaled - linearLimit + 1) * (maxTotal * 0.042))
    return Math.min(maxTotal, linearLimit + extra)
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

const disposeMaterial = (mat: THREE.Material, disposedTextures?: Set<THREE.Texture>): void => {
    for (const val of Object.values(mat)) {
        if (val instanceof THREE.Texture) {
            if (!disposedTextures || !disposedTextures.has(val)) {
                disposedTextures?.add(val)
                val.dispose()
            }
        }
    }
    mat.dispose()
}

const disposeObjectResources = (root: THREE.Object3D): void => {
    const disposedTextures = new Set<THREE.Texture>()
    root.traverse(child => {
        if (!(child instanceof THREE.Mesh)) return
        child.geometry.dispose()
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        for (const mat of mats) {
            if (mat) disposeMaterial(mat, disposedTextures)
        }
    })
}

const computeEarthLandNormal = (slotIdx: number, out: THREE.Vector3): THREE.Vector3 => {
    const baseIdx = slotIdx % EARTH_LAND_UVS.length
    const ring = Math.floor(slotIdx / EARTH_LAND_UVS.length)
    let [u, v] = EARTH_LAND_UVS[baseIdx]

    if (ring > 0) {
        const angle = slotIdx * GOLDEN_ANGLE
        const spread = Math.min(0.028, 0.007 + ring * 0.0042)
        u = (u + Math.cos(angle) * spread + 1) % 1
        v = THREE.MathUtils.clamp(v + Math.sin(angle) * spread * 0.7, 0.10, 0.84)
    }

    const phi = u * Math.PI * 2
    const theta = v * Math.PI
    const sinTheta = Math.sin(theta)

    return out.set(
        -Math.cos(phi) * sinTheta,
        Math.cos(theta),
        Math.sin(phi) * sinTheta
    ).normalize()
}

export const createUpgradeModelsLayer = (mounts: StageMounts): UpgradeModelsLayer => {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)

    const isCompact = typeof window !== 'undefined'
        ? window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
        : false

    const templates = new Map<string, InstancedTemplate>()
    const loading = new Set<string>()
    const failed = new Set<string>()
    const batches = new Map<string, UpgradeBatch>()
    let disposed = false
    let activeLoadCount = 0
    const MAX_CONCURRENT_LOADS = 3

    // Scratch math objects (zero per-frame allocations)
    const scratchNormal = new THREE.Vector3()
    const scratchAlign = new THREE.Quaternion()
    const scratchYaw = new THREE.Quaternion()
    const scratchSpin = new THREE.Quaternion()
    const scratchMat = new THREE.Matrix4()
    const scratchPos = new THREE.Vector3()
    const scratchQuat = new THREE.Quaternion()
    const scratchScale = new THREE.Vector3()
    const scratchEuler = new THREE.Euler()
    const scratchBasisMat = new THREE.Matrix4()
    const scratchRight = new THREE.Vector3()
    const scratchUp = new THREE.Vector3()
    const scratchFwd = new THREE.Vector3()

    interface SwarmTemplate {
        geometry: THREE.BufferGeometry
        material: THREE.Material
    }

    const swarmTemplates = new Map<string, SwarmTemplate>()
    const swarmLoading = new Set<string>()
    const swarmFailed = new Set<string>()
    const stageSwarms = new Map<StageId, ShellSwarmBinding>()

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
                const gltf = await loader.loadAsync(assetUrl(`/models/upgrades/${file}`))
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
                geom.deleteAttribute('skinIndex')
                geom.deleteAttribute('skinWeight')
                geom.applyMatrix4(mesh.matrixWorld)
                geom.translate(-center.x, -center.y, -center.z)
                geom.scale(normScale, normScale, normScale)
                geom.computeBoundingSphere()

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

    const ensureStageShellSwarm = (stage: StageId): void => {
        if (stageSwarms.has(stage)) return
        const spec = STAGE_SWARM_SPECS[stage]
        const maxTotal = isCompact ? Math.floor(spec.maxTotal * 0.5) : spec.maxTotal

        loadSwarmTemplate(spec.file, tpl => {
            if (disposed || stageSwarms.has(stage)) return

            const mount = getOrbitMount(stage)
            const shellCount = 3
            const perShell = Math.ceil(maxTotal / shellCount)
            const speedFactors = [1.15, 0.82, -0.58]
            const tiltOffsetsX = [0.22, -0.34, 0.14]
            const tiltOffsetsZ = [-0.18, 0.28, -0.32]
            const shells: Array<{ group: THREE.Group; mesh: THREE.InstancedMesh; speed: number }> = []

            for (let s = 0; s < shellCount; s++) {
                const group = new THREE.Group()
                group.rotation.set(tiltOffsetsX[s], 0, tiltOffsetsZ[s])
                const inst = new THREE.InstancedMesh(tpl.geometry, tpl.material, perShell)
                inst.count = 0
                inst.frustumCulled = false

                for (let i = 0; i < perShell; i++) {
                    const globalIdx = i * shellCount + s
                    const fracR = radicalInverse2(globalIdx + 1)
                    const orbitR = spec.baseRadius + fracR * spec.radiusSpan
                    const angle = globalIdx * GOLDEN_ANGLE
                    const incSeed = ((globalIdx * 0.7548776662) % 1) * 2 - 1
                    const inc = incSeed * spec.spreadTilt * Math.PI * 0.45

                    const x = Math.cos(angle) * orbitR
                    const z = Math.sin(angle) * orbitR * Math.cos(inc)
                    const y = Math.sin(angle) * orbitR * Math.sin(inc)

                    scratchPos.set(x, y, z)
                    scratchEuler.set(inc, -angle, globalIdx * 0.73)
                    scratchQuat.setFromEuler(scratchEuler)
                    scratchScale.setScalar(spec.scale * (0.82 + (globalIdx % 5) * 0.08))
                    scratchMat.compose(scratchPos, scratchQuat, scratchScale)
                    inst.setMatrixAt(i, scratchMat)
                }
                inst.instanceMatrix.needsUpdate = true

                group.add(inst)
                group.visible = false
                mount.add(group)
                shells.push({ group, mesh: inst, speed: spec.speed * speedFactors[s] })
            }

            stageSwarms.set(stage, {
                stage,
                mount,
                shells,
                maxTotal,
                lastCount: -1
            })
        })
    }

    const loadTemplate = (spec: UpgradeModelSpec): void => {
        if (templates.has(spec.id) || loading.has(spec.id) || failed.has(spec.id)) return
        if (activeLoadCount >= MAX_CONCURRENT_LOADS) return
        loading.add(spec.id)
        activeLoadCount += 1

        const url = assetUrl(`/models/upgrades/${spec.file}`)
        const startLoad = async (): Promise<void> => {
            try {
                await MeshoptDecoder.ready
                const gltf = await loader.loadAsync(url)

                if (disposed) {
                    disposeObjectResources(gltf.scene)
                    return
                }

                gltf.scene.updateMatrixWorld(true)
                gltf.scene.traverse(child => {
                    if (child instanceof THREE.InstancedMesh) {
                        child.computeBoundingBox()
                    }
                })
                const box = new THREE.Box3().setFromObject(gltf.scene)
                const size = new THREE.Vector3()
                const center = new THREE.Vector3()
                box.getSize(size)
                box.getCenter(center)

                const maxDim = Math.max(size.x, size.y, size.z, 1e-4)
                const normScale = 1 / maxDim
                const normOffsetY = spec.placement === 'surface' ? -box.min.y * normScale : -center.y * normScale
                const normMat = new THREE.Matrix4().compose(
                    new THREE.Vector3(-center.x * normScale, normOffsetY, -center.z * normScale),
                    new THREE.Quaternion(),
                    new THREE.Vector3(normScale, normScale, normScale)
                )

                const parts: Array<BakedPart> = []
                const bakedMatCache = new Map<THREE.Material, THREE.Material>()
                const instMat = new THREE.Matrix4()

                gltf.scene.traverse(child => {
                    if (!(child instanceof THREE.Mesh)) return
                    const rawMat = Array.isArray(child.material) ? child.material[0] : child.material
                    if (!rawMat) return

                    const cachedMat = bakedMatCache.get(rawMat)
                    const mat: THREE.Material = cachedMat ?? rawMat.clone()
                    if (!cachedMat) {
                        sanitizeMaterial(mat)
                        bakedMatCache.set(rawMat, mat)
                    }

                    if (child instanceof THREE.InstancedMesh) {
                        const expanded: Array<THREE.BufferGeometry> = []
                        for (let i = 0; i < child.count; i++) {
                            child.getMatrixAt(i, instMat)
                            const g = child.geometry.clone()
                            g.deleteAttribute('skinIndex')
                            g.deleteAttribute('skinWeight')
                            const bakeMat = new THREE.Matrix4()
                                .multiplyMatrices(normMat, child.matrixWorld)
                                .multiply(instMat)
                            g.applyMatrix4(bakeMat)
                            expanded.push(g)
                        }
                        if (expanded.length > 0) {
                            const merged = mergeGeometries(expanded, false)
                            if (merged) {
                                for (const g of expanded) g.dispose()
                                merged.computeBoundingSphere()
                                parts.push({ geometry: merged, material: mat })
                            } else {
                                for (const g of expanded) {
                                    g.computeBoundingSphere()
                                    parts.push({ geometry: g, material: mat })
                                }
                            }
                        }
                        return
                    }

                    const geom = child.geometry.clone()
                    geom.deleteAttribute('skinIndex')
                    geom.deleteAttribute('skinWeight')
                    const bakeMat = new THREE.Matrix4().multiplyMatrices(normMat, child.matrixWorld)
                    geom.applyMatrix4(bakeMat)
                    geom.computeBoundingSphere()

                    parts.push({ geometry: geom, material: mat })
                })

                disposeObjectResources(gltf.scene)

                if (parts.length === 0) {
                    failed.add(spec.id)
                    return
                }

                templates.set(spec.id, { parts })
            }
            catch {
                failed.add(spec.id)
            }
            finally {
                loading.delete(spec.id)
                activeLoadCount = Math.max(0, activeLoadCount - 1)
            }
        }

        void startLoad()
    }

    const createInstancedMeshesForCapacity = (
        template: InstancedTemplate,
        mount: THREE.Group,
        capacity: number,
        visible: boolean
    ): Array<THREE.InstancedMesh> => {
        const meshes: Array<THREE.InstancedMesh> = []
        let sharedMatrix: THREE.InstancedBufferAttribute | null = null

        for (let i = 0; i < template.parts.length; i++) {
            const part = template.parts[i]
            const inst = new THREE.InstancedMesh(part.geometry, part.material, capacity)
            inst.count = 0
            inst.visible = visible
            inst.frustumCulled = false
            if (i === 0) {
                sharedMatrix = inst.instanceMatrix
            } else if (sharedMatrix) {
                // Share the exact same GPU instanceMatrix buffer across all sub-meshes of this GLB
                inst.instanceMatrix = sharedMatrix
            }
            mount.add(inst)
            meshes.push(inst)
        }
        return meshes
    }

    const growBatch = (batch: UpgradeBatch, minCapacity: number, isViewed: boolean): void => {
        let nextCap = Math.max(8, batch.capacity)
        while (nextCap < minCapacity) nextCap *= 2

        const growFloat = (oldArr: Float32Array): Float32Array => {
            const next = new Float32Array(nextCap)
            next.set(oldArr)
            return next
        }

        batch.posX = growFloat(batch.posX)
        batch.posY = growFloat(batch.posY)
        batch.posZ = growFloat(batch.posZ)
        batch.quatX = growFloat(batch.quatX)
        batch.quatY = growFloat(batch.quatY)
        batch.quatZ = growFloat(batch.quatZ)
        batch.quatW = growFloat(batch.quatW)
        batch.baseAngle = growFloat(batch.baseAngle)
        batch.orbitRadius = growFloat(batch.orbitRadius)
        batch.orbitSpeed = growFloat(batch.orbitSpeed)
        batch.cosInc = growFloat(batch.cosInc)
        batch.sinInc = growFloat(batch.sinInc)
        batch.phase = growFloat(batch.phase)
        batch.spawnAge = growFloat(batch.spawnAge)

        const newMeshes = createInstancedMeshesForCapacity(batch.template, batch.mount, nextCap, isViewed)
        if (batch.meshes.length > 0 && batch.count > 0) {
            newMeshes[0].instanceMatrix.array.set(
                batch.meshes[0].instanceMatrix.array.subarray(0, batch.count * 16)
            )
            newMeshes[0].instanceMatrix.needsUpdate = true
        }
        for (const m of newMeshes) m.count = batch.count

        for (const oldMesh of batch.meshes) {
            batch.mount.remove(oldMesh)
            oldMesh.dispose()
        }

        batch.meshes = newMeshes
        batch.capacity = nextCap
        batch.settled = false
    }

    const initInstanceSlot = (batch: UpgradeBatch, copyIdx: number): void => {
        const spec = batch.spec
        const orderIdx = STAGE_ORDER_INDEX[spec.id] ?? 0
        const stride = spec.placement === 'surface'
            ? Math.max(1, stageSurfaceCounters[spec.stage])
            : Math.max(1, stageOrbitCounters[spec.stage])
        const slotIdx = copyIdx * stride + orderIdx

        batch.spawnAge[copyIdx] = 0
        batch.phase[copyIdx] = slotIdx * 1.13

        if (spec.placement === 'surface') {
            const bodyRadius = BODY_RADII[spec.stage] ?? 2

            if (spec.stage === 'earth') {
                computeEarthLandNormal(slotIdx, scratchNormal)
            } else {
                const y = 0.82 - radicalInverse2(slotIdx + 1) * 1.64
                const rXZ = Math.sqrt(Math.max(0, 1 - y * y))
                const phi = slotIdx * GOLDEN_ANGLE
                scratchNormal.set(Math.cos(phi) * rXZ, y, Math.sin(phi) * rXZ).normalize()
            }

            const r = bodyRadius * 0.985
            batch.posX[copyIdx] = scratchNormal.x * r
            batch.posY[copyIdx] = scratchNormal.y * r
            batch.posZ[copyIdx] = scratchNormal.z * r

            scratchAlign.setFromUnitVectors(UP_VEC, scratchNormal)
            scratchYaw.setFromAxisAngle(UP_VEC, (slotIdx * 1.6180339) % (Math.PI * 2))
            scratchQuat.copy(scratchAlign).multiply(scratchYaw)

            batch.quatX[copyIdx] = scratchQuat.x
            batch.quatY[copyIdx] = scratchQuat.y
            batch.quatZ[copyIdx] = scratchQuat.z
            batch.quatW[copyIdx] = scratchQuat.w
        } else {
            const baseR = spec.orbitRadius ?? 3
            const ringTier = Math.floor(copyIdx / 8)
            const orbitR = baseR + (copyIdx % 8) * 0.11 + ringTier * 0.065
            const maxTilt = spec.stage === 'blackhole' ? 0.46 : 0.68
            const tiltFrac = radicalInverse2(slotIdx + 1) * 2 - 1
            const orbitTilt = tiltFrac * maxTilt

            batch.baseAngle[copyIdx] = slotIdx * GOLDEN_ANGLE
            batch.orbitRadius[copyIdx] = orbitR
            batch.orbitSpeed[copyIdx] = (spec.orbitSpeed ?? 0.25) * (0.88 + (copyIdx % 5) * 0.06)
            batch.cosInc[copyIdx] = Math.cos(orbitTilt)
            batch.sinInc[copyIdx] = Math.sin(orbitTilt)
        }
    }

    const getOrCreateBatch = (spec: UpgradeModelSpec, template: InstancedTemplate, isViewed: boolean): UpgradeBatch => {
        const existing = batches.get(spec.id)
        if (existing) return existing

        const initialCap = 8
        const mount = spec.placement === 'surface'
            ? getSurfaceMount(spec.stage)
            : getOrbitMount(spec.stage)
        const meshes = createInstancedMeshesForCapacity(template, mount, initialCap, isViewed)

        const batch: UpgradeBatch = {
            spec,
            template,
            mount,
            meshes,
            capacity: initialCap,
            count: 0,
            posX: new Float32Array(initialCap),
            posY: new Float32Array(initialCap),
            posZ: new Float32Array(initialCap),
            quatX: new Float32Array(initialCap),
            quatY: new Float32Array(initialCap),
            quatZ: new Float32Array(initialCap),
            quatW: new Float32Array(initialCap),
            baseAngle: new Float32Array(initialCap),
            orbitRadius: new Float32Array(initialCap),
            orbitSpeed: new Float32Array(initialCap),
            cosInc: new Float32Array(initialCap),
            sinInc: new Float32Array(initialCap),
            phase: new Float32Array(initialCap),
            spawnAge: new Float32Array(initialCap),
            settled: false,
            lastPulseActive: false
        }
        batches.set(spec.id, batch)
        return batch
    }

    const update = (dt: number, simTime: number, bridge: GameBridgeState): void => {
        if (disposed) return

        const viewedStage = bridge.viewedStage
        const clickPulse = bridge.clickPulse
        const pulseActive = clickPulse > 0.002

        for (const batch of batches.values()) {
            const visible = batch.spec.stage === viewedStage && batch.count > 0
            if (batch.meshes.length > 0 && batch.meshes[0].visible !== visible) {
                for (const m of batch.meshes) m.visible = visible
            }
        }

        const stageSpecs = SPECS_BY_STAGE[viewedStage]
        for (let s = 0; s < stageSpecs.length; s++) {
            const spec = stageSpecs[s]
            const owned = bridge.upgradeCounts[spec.id] ?? 0
            const targetCount = ownedToHeroCount(owned, spec.placement)
            const existingBatch = batches.get(spec.id)

            if (targetCount === 0) {
                if (existingBatch && existingBatch.count > 0) {
                    existingBatch.count = 0
                    for (const m of existingBatch.meshes) {
                        m.count = 0
                        m.visible = false
                    }
                }
                continue
            }

            const template = templates.get(spec.id)
            if (!template) {
                loadTemplate(spec)
                continue
            }

            const batch = existingBatch ?? getOrCreateBatch(spec, template, true)
            if (targetCount > batch.capacity) {
                growBatch(batch, targetCount, true)
            }

            if (targetCount > batch.count) {
                for (let i = batch.count; i < targetCount; i++) {
                    initInstanceSlot(batch, i)
                }
                batch.count = targetCount
                batch.settled = false
            } else if (targetCount < batch.count) {
                batch.count = targetCount
                batch.settled = false
            }

            for (const m of batch.meshes) {
                m.count = batch.count
                m.visible = batch.count > 0
            }

            // Slight density scale compaction when dozens of 3D models crowd a planet/orbit
            const densityShrink = batch.count > 16
                ? Math.max(0.62, 1 - (batch.count - 16) * 0.0065)
                : 1
            const baseScale = spec.scale * densityShrink
            const pulseScale = 1 + 0.085 * clickPulse

            if (spec.placement === 'surface') {
                if (batch.settled && !pulseActive && !batch.lastPulseActive) {
                    continue
                }

                let allSettled = true
                const mesh0 = batch.meshes[0]
                for (let i = 0; i < batch.count; i++) {
                    let age = batch.spawnAge[i]
                    if (age < SPAWN_DURATION) {
                        age = Math.min(SPAWN_DURATION, age + dt)
                        batch.spawnAge[i] = age
                        if (age < SPAWN_DURATION) allSettled = false
                    }

                    const spawnT = age / SPAWN_DURATION
                    const popScale = spawnT >= 1 ? 1 : backOut(spawnT)

                    scratchPos.set(batch.posX[i], batch.posY[i], batch.posZ[i])
                    scratchQuat.set(batch.quatX[i], batch.quatY[i], batch.quatZ[i], batch.quatW[i])
                    scratchScale.setScalar(baseScale * popScale * pulseScale)
                    scratchMat.compose(scratchPos, scratchQuat, scratchScale)
                    mesh0.setMatrixAt(i, scratchMat)
                }

                mesh0.instanceMatrix.needsUpdate = true
                batch.settled = allSettled
                batch.lastPulseActive = pulseActive
            } else {
                // Orbital 3D GLB instances: fast analytical transform (no Object3D.lookAt overhead)
                const mesh0 = batch.meshes[0]
                const isTangent = spec.motion === 'tangent-flight' || spec.motion === 'glb'

                for (let i = 0; i < batch.count; i++) {
                    let age = batch.spawnAge[i]
                    if (age < SPAWN_DURATION) {
                        age = Math.min(SPAWN_DURATION, age + dt)
                        batch.spawnAge[i] = age
                    }

                    const spawnT = age / SPAWN_DURATION
                    const popScale = spawnT >= 1 ? 1 : backOut(spawnT)
                    const angle = batch.baseAngle[i] + simTime * batch.orbitSpeed[i]
                    const cosA = Math.cos(angle)
                    const sinA = Math.sin(angle)
                    const r = batch.orbitRadius[i]
                    const cosInc = batch.cosInc[i]
                    const sinInc = batch.sinInc[i]

                    scratchPos.set(cosA * r, sinA * r * sinInc, sinA * r * cosInc)

                    if (isTangent) {
                        scratchFwd.set(-sinA, cosA * sinInc, cosA * cosInc).normalize()
                        scratchRight.crossVectors(UP_VEC, scratchFwd)
                        if (scratchRight.lengthSq() < 1e-5) scratchRight.set(1, 0, 0)
                        else scratchRight.normalize()
                        scratchUp.crossVectors(scratchFwd, scratchRight)
                        scratchBasisMat.makeBasis(scratchRight, scratchUp, scratchFwd)
                        scratchQuat.setFromRotationMatrix(scratchBasisMat)
                    } else {
                        scratchSpin.setFromAxisAngle(UP_VEC, simTime * 0.55 + batch.phase[i])
                        scratchQuat.copy(scratchSpin)
                    }

                    scratchScale.setScalar(baseScale * popScale * pulseScale)
                    scratchMat.compose(scratchPos, scratchQuat, scratchScale)
                    mesh0.setMatrixAt(i, scratchMat)
                }

                mesh0.instanceMatrix.needsUpdate = true
            }
        }

        for (const [stage, swarm] of stageSwarms.entries()) {
            if (stage !== viewedStage) {
                for (const shell of swarm.shells) shell.group.visible = false
            }
        }

        const viewedTotal = bridge.structureCounts[viewedStage] ?? 0
        if (viewedTotal > 0) {
            const swarm = stageSwarms.get(viewedStage)
            if (!swarm) {
                ensureStageShellSwarm(viewedStage)
            } else {
                const spec = STAGE_SWARM_SPECS[viewedStage]
                const desiredTotal = ownedToSwarmCount(viewedTotal, spec.countMultiplier, swarm.maxTotal)
                const shellCount = swarm.shells.length

                if (desiredTotal !== swarm.lastCount) {
                    swarm.lastCount = desiredTotal
                    const basePerShell = Math.floor(desiredTotal / shellCount)
                    const remainder = desiredTotal % shellCount
                    for (let s = 0; s < shellCount; s++) {
                        swarm.shells[s].mesh.count = basePerShell + (s < remainder ? 1 : 0)
                    }
                }

                for (let s = 0; s < shellCount; s++) {
                    const shell = swarm.shells[s]
                    shell.group.visible = shell.mesh.count > 0
                    if (shell.group.visible) {
                        shell.group.rotation.y += dt * shell.speed
                    }
                }
            }
        } else {
            const swarm = stageSwarms.get(viewedStage)
            if (swarm) {
                for (const shell of swarm.shells) shell.group.visible = false
            }
        }
    }

    const dispose = (): void => {
        disposed = true

        for (const batch of batches.values()) {
            for (const m of batch.meshes) {
                batch.mount.remove(m)
                m.dispose()
            }
        }
        batches.clear()

        const disposedTextures = new Set<THREE.Texture>()
        for (const template of templates.values()) {
            const disposedMats = new Set<THREE.Material>()
            for (const part of template.parts) {
                part.geometry.dispose()
                if (!disposedMats.has(part.material)) {
                    disposedMats.add(part.material)
                    disposeMaterial(part.material, disposedTextures)
                }
            }
        }
        templates.clear()

        for (const swarm of stageSwarms.values()) {
            for (const shell of swarm.shells) {
                swarm.mount.remove(shell.group)
                shell.mesh.dispose()
            }
        }
        stageSwarms.clear()

        for (const tpl of swarmTemplates.values()) {
            tpl.geometry.dispose()
            disposeMaterial(tpl.material, disposedTextures)
        }
        swarmTemplates.clear()

        swarmLoading.clear()
        swarmFailed.clear()
        loading.clear()
        failed.clear()
    }

    return { update, dispose }
}
