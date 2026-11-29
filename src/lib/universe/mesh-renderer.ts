import type { StageId } from '@/lib/game/types'
import type { UniverseFrame } from '@/lib/universe/store'

import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { computeCamera, createBasis } from '@/lib/universe/camera'
import { assetUrl } from '@/lib/utils'
import { CELESTIAL_SPECS, createCelestialScene } from '@/lib/universe/celestial-scene'
import { getGameBridge, syncBridgeStageFromStorage } from '@/lib/universe/game-bridge'

export interface BlackHoleRenderer {
    render: (frame: UniverseFrame) => void
    dispose: () => void
}

const BLACK_HOLE_RADIUS = 1.5
const DISK_INNER_RADIUS = 1.72
const DISK_OUTER_RADIUS = 7.4
// Negative X pitch tilts the near arc forward (+Z) and far arc back (-Z) so we view the disk from above
const DISK_BASE_PITCH = -(Math.PI / 2 - 0.48)
const DISK_BASE_YAW = 0.12
const DISK_BASE_SLANT = -0.28
const INTERACTIVE_SELECTOR = 'a, button, input, textarea, select, label, [role="button"], [data-no-orbit], [data-game-ui]'

const STAR_VERTEX_SHADER = `
uniform float uTime;
uniform float uPixelRatio;
attribute float size;
attribute float twinkle;
varying vec3 vColor;
varying float vTwinkle;

void main() {
    vColor = color;
    vTwinkle = sin(uTime * 2.2 + twinkle) * 0.5 + 0.5;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(size * uPixelRatio * (260.0 / max(-mvPosition.z, 1.0)), 0.8, 12.0);
    gl_Position = projectionMatrix * mvPosition;
}
`

const STAR_FRAGMENT_SHADER = `
uniform float uStarGain;
varying vec3 vColor;
varying float vTwinkle;

void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;

    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
    alpha *= (0.25 + vTwinkle * 0.75) * uStarGain;

    gl_FragColor = vec4(vColor, alpha);
}
`

const EVENT_HORIZON_VERTEX_SHADER = `
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewPos = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`

const EVENT_HORIZON_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uReveal;
uniform float uBoost;
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    vec3 viewDir = normalize(-vViewPos);
    float fresnel = 1.0 - abs(dot(normalize(vViewNormal), viewDir));
    fresnel = pow(clamp(fresnel, 0.0, 1.0), 2.6);

    // Warm corona-amber rim matching site tokens (--corona / --ember)
    vec3 glowColor = mix(vec3(0.95, 0.55, 0.18), vec3(1.0, 0.84, 0.52), fresnel);
    float pulse = sin(uTime * 2.2) * 0.12 + 0.88;
    float gain = (0.48 + 0.25 * uBoost) * uReveal;

    gl_FragColor = vec4(glowColor * fresnel * pulse * (1.2 + 0.35 * uBoost), fresnel * gain);
}
`

const DISK_VERTEX_SHADER = `
varying vec2 vLocalPos;
varying float vRadius;

void main() {
    vLocalPos = position.xy;
    vRadius = length(position.xy);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const DISK_FRAGMENT_SHADER = `
uniform float uTime;
uniform vec3 uColorHot;
uniform vec3 uColorMid1;
uniform vec3 uColorMid2;
uniform vec3 uColorMid3;
uniform vec3 uColorOuter;
uniform float uNoiseScale;
uniform float uFlowSpeed;
uniform float uDensity;
uniform float uDiskGain;
uniform float uReveal;

varying vec2 vLocalPos;
varying float vRadius;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
    float normalizedRadius = smoothstep(${DISK_INNER_RADIUS.toFixed(2)}, ${DISK_OUTER_RADIUS.toFixed(2)}, vRadius);
    float angle = atan(vLocalPos.y, vLocalPos.x);

    // Seamless differential Keplerian swirl (inner plasma orbits faster than outer plasma)
    float angularSpeed = 0.4 + 1.25 / (normalizedRadius + 0.35);
    float rotAngle = angle - uTime * angularSpeed * uFlowSpeed;
    float spiralTwist = rotAngle - (1.0 / (normalizedRadius + 0.18)) * 1.75;

    vec2 polar1 = vec2(cos(spiralTwist), sin(spiralTwist)) * (1.25 + normalizedRadius * 2.5);
    vec2 polar2 = vec2(cos(rotAngle * 2.0 - normalizedRadius * 4.8), sin(rotAngle * 2.0 - normalizedRadius * 4.8)) * (2.1 + normalizedRadius * 3.6);

    float noiseVal1 = snoise(vec3(polar1 * (uNoiseScale * 0.55), uTime * 0.28));
    float noiseVal2 = snoise(vec3(polar2 * (uNoiseScale * 0.65) + 1.3, uTime * 0.42));
    float noiseVal3 = snoise(vec3(polar1 * (uNoiseScale * 1.75) + 2.7, uTime * 0.58));

    float noiseVal = (noiseVal1 * 0.45 + noiseVal2 * 0.35 + noiseVal3 * 0.2);
    noiseVal = (noiseVal + 1.0) * 0.5;

    float filament = 0.8 + 0.2 * sin(spiralTwist * 3.0 + noiseVal * 2.2);

    // Hot incandescent inner edge (--flare) fading through gold/amber (--corona, --ember) to burnt --umber
    vec3 color = uColorHot;
    color = mix(color, uColorMid1, smoothstep(0.04, 0.28, normalizedRadius));
    color = mix(color, uColorMid2, smoothstep(0.22, 0.54, normalizedRadius));
    color = mix(color, uColorMid3, smoothstep(0.48, 0.78, normalizedRadius));
    color = mix(color, uColorOuter, smoothstep(0.74, 0.98, normalizedRadius));

    color *= (0.55 + noiseVal * 0.9) * filament;
    float brightness = pow(1.0 - normalizedRadius, 1.4) * 2.1 + 0.32;
    brightness *= (0.35 + noiseVal * 1.75);

    float pulse = sin(uTime * 1.8 + normalizedRadius * 10.0 + rotAngle * 2.0) * 0.12 + 0.88;
    brightness *= pulse * uDiskGain;

    float revealEdge = smoothstep(uReveal + 0.15, max(0.0, uReveal - 0.15), normalizedRadius) * uReveal;
    float alpha = uDensity * (0.2 + noiseVal * 0.85) * min(uDiskGain, 1.0);
    alpha *= smoothstep(0.0, 0.12, normalizedRadius);
    alpha *= (1.0 - smoothstep(0.8, 1.0, normalizedRadius));
    alpha *= revealEdge;
    alpha = clamp(alpha, 0.0, 1.0);

    gl_FragColor = vec4(color * brightness, alpha);
}
`

// Warps ONLY the background space (Milky Way + stars) before the black hole is composited on top
const LENSING_SHADER = {
    uniforms: {
        tDiffuse: { value: null },
        blackHoleScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
        shadowRadius: { value: 0.1 },
        lensingStrength: { value: 1.45 },
        lensingRadius: { value: 0.68 },
        aspectRatio: { value: 1 },
        uPointer: { value: new THREE.Vector2() },
        uPointerPull: { value: 0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 blackHoleScreenPos;
        uniform float shadowRadius;
        uniform float lensingStrength;
        uniform float lensingRadius;
        uniform float aspectRatio;
        uniform vec2 uPointer;
        uniform float uPointerPull;
        varying vec2 vUv;

        void main() {
            vec2 screenPos = vUv;

            // Subtle cursor spacetime bend on background stars
            vec2 pointerUv = vec2((uPointer.x / max(aspectRatio, 0.0001) + 1.0) * 0.5, (uPointer.y + 1.0) * 0.5);
            vec2 toPointer = screenPos - pointerUv;
            toPointer.x *= aspectRatio;
            float pDist2 = dot(toPointer, toPointer);
            vec2 pointerOffset = toPointer * (uPointerPull * 0.0014 / (pDist2 + 0.004)) * exp(-pDist2 * 10.0);
            pointerOffset.x /= max(aspectRatio, 0.0001);
            screenPos += pointerOffset;

            // Strong Einstein gravitational lensing around the black hole on background space only
            vec2 toCenter = screenPos - blackHoleScreenPos;
            toCenter.x *= aspectRatio;
            float dist = length(toCenter);

            float einsteinR = shadowRadius * 2.15;
            float safeDist = max(dist, shadowRadius * 0.38);
            float deflection = (einsteinR * einsteinR) / (safeDist + 0.01) * lensingStrength;
            float outerFalloff = smoothstep(lensingRadius, shadowRadius * 0.75, dist);
            float distortionAmount = clamp(deflection * outerFalloff, 0.0, 0.68);

            vec2 dir = toCenter / max(dist, 0.0001);
            vec2 offset = dir * distortionAmount;
            offset.x /= max(aspectRatio, 0.0001);

            vec2 warpedUv = clamp(screenPos - offset, 0.0, 1.0);
            vec3 col = texture2D(tDiffuse, warpedUv).rgb;

            // Grade strongly bent lensing arcs into the site's warm gold/amber palette (no RGB split)
            float warpFactor = smoothstep(0.03, 0.35, distortionAmount);
            float luma = dot(col, vec3(0.299, 0.587, 0.114));
            vec3 warmGold = mix(vec3(0.85, 0.48, 0.17), vec3(1.0, 0.9, 0.72), smoothstep(0.08, 0.65, luma));
            col = mix(col, warmGold * (luma * 1.15), warpFactor * 0.72);

            gl_FragColor = vec4(col, 1.0);
        }
    `
}

// Final ACES filmic tone mapping + subtle photon ring after bloom
const OUTPUT_SHADER = {
    uniforms: {
        tDiffuse: { value: null },
        blackHoleScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
        shadowRadius: { value: 0.1 },
        aspectRatio: { value: 1 },
        uExposure: { value: 1.15 },
        uReveal: { value: 1 },
        uPhotonRingGain: { value: 1 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 blackHoleScreenPos;
        uniform float shadowRadius;
        uniform float aspectRatio;
        uniform float uExposure;
        uniform float uReveal;
        uniform float uPhotonRingGain;
        varying vec2 vUv;

        vec3 acesFilm(vec3 x) {
            return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        }

        void main() {
            vec3 col = texture2D(tDiffuse, vUv).rgb;

            vec2 toCenter = vUv - blackHoleScreenPos;
            toCenter.x *= aspectRatio;
            float dist = length(toCenter);
            float ringDist = (dist - shadowRadius * 1.08) / max(shadowRadius * 0.12, 0.005);
            float photonRing = exp(-ringDist * ringDist) * 0.2 * uReveal * uPhotonRingGain;
            col += vec3(1.0, 0.78, 0.42) * photonRing;

            col = acesFilm(col * uExposure);
            col = pow(col, vec3(1.0 / 2.2));

            gl_FragColor = vec4(col, 1.0);
        }
    `
}

export const createMeshRenderer = (canvas: HTMLCanvasElement, onFailure: () => void): BlackHoleRenderer | null => {
    let webgl: THREE.WebGLRenderer

    try {
        webgl = new THREE.WebGLRenderer({
            canvas,
            alpha: false,
            antialias: true,
            powerPreference: 'high-performance'
        })
    }
    catch {
        return null
    }

    webgl.setClearColor(0x000000, 1)
    webgl.setPixelRatio(1)

    const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
    const maxPixels = compact ? 1100000 : 3800000

    let cssWidth = canvas.clientWidth || window.innerWidth
    let cssHeight = canvas.clientHeight || window.innerHeight
    let currentWidth = 0
    let currentHeight = 0
    let disposed = false
    let lost = false

    // Separate scenes so gravitational lensing bends ONLY the background space, never enlarging the black hole
    const bgScene = new THREE.Scene()
    bgScene.fog = new THREE.FogExp2(0x020100, 0.00045)

    const holeScene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(60, cssWidth / Math.max(1, cssHeight), 0.1, 6000)

    // Starfield tuned to warm cream, pale gold and muted starlight blue (--flare, --corona, --jet)
    const starCount = compact ? 50000 : 120000
    const starGeometry = new THREE.BufferGeometry()
    const starPositions = new Float32Array(starCount * 3)
    const starColors = new Float32Array(starCount * 3)
    const starSizes = new Float32Array(starCount)
    const starTwinkle = new Float32Array(starCount)
    const starFieldRadius = 1800
    const starPalette = [
        new THREE.Color(0xfff6e5),
        new THREE.Color(0xf7dfb4),
        new THREE.Color(0xf0c784),
        new THREE.Color(0xffffff),
        new THREE.Color(0xd7e1f0),
        new THREE.Color(0xe6b87a),
        new THREE.Color(0xcbd7ea)
    ]

    for (let i = 0; i < starCount; i++) {
        const i3 = i * 3
        const phi = Math.acos(-1 + (2 * i) / starCount)
        const theta = Math.sqrt(starCount * Math.PI) * phi
        const radius = Math.cbrt(Math.random()) * starFieldRadius + 120

        starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta)
        starPositions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
        starPositions[i3 + 2] = radius * Math.cos(phi)

        const baseColor = starPalette[Math.floor(Math.random() * starPalette.length)]
        const scale = Math.random() * 0.65 + 0.25

        starColors[i3] = baseColor.r * scale
        starColors[i3 + 1] = baseColor.g * scale
        starColors[i3 + 2] = baseColor.b * scale
        starSizes[i] = THREE.MathUtils.randFloat(0.6, 2.6)
        starTwinkle[i] = Math.random() * Math.PI * 2
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3))
    starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1))
    starGeometry.setAttribute('twinkle', new THREE.BufferAttribute(starTwinkle, 1))

    const starMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
            uStarGain: { value: 1 }
        },
        vertexShader: STAR_VERTEX_SHADER,
        fragmentShader: STAR_FRAGMENT_SHADER,
        transparent: true,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })

    const bgGroup = new THREE.Group()

    bgScene.add(bgGroup)

    // Subtle Milky Way sky sphere so gravitational space-bending is visibly readable behind the hole
    const skyGeometry = new THREE.SphereGeometry(2200, 64, 32)
    const skyMaterial = new THREE.MeshBasicMaterial({
        color: 0xdcc8ae,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        fog: false
    })
    const skyMesh = new THREE.Mesh(skyGeometry, skyMaterial)
    const textureLoader = new THREE.TextureLoader()
    let skyTexture: THREE.Texture | null = null

    textureLoader.load(assetUrl('/textures/blackhole/milkyway.jpg'), texture => {
        if (disposed) {
            texture.dispose()

            return
        }

        texture.colorSpace = THREE.SRGBColorSpace
        texture.needsUpdate = true
        skyTexture = texture
        skyMaterial.map = texture
        skyMaterial.needsUpdate = true
    })

    skyMesh.rotation.set(0.35, 0.6, -0.28)
    bgGroup.add(skyMesh)

    const stars = new THREE.Points(starGeometry, starMaterial)

    bgGroup.add(stars)

    const orbitGroup = new THREE.Group()

    holeScene.add(orbitGroup)

    // Warm Fresnel event horizon halo
    const eventHorizonGeom = new THREE.SphereGeometry(BLACK_HOLE_RADIUS * 1.08, 96, 48)
    const eventHorizonMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uReveal: { value: 0 },
            uBoost: { value: 0 }
        },
        vertexShader: EVENT_HORIZON_VERTEX_SHADER,
        fragmentShader: EVENT_HORIZON_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    })

    const eventHorizon = new THREE.Mesh(eventHorizonGeom, eventHorizonMat)

    orbitGroup.add(eventHorizon)

    // Solid black shadow sphere
    const blackHoleGeom = new THREE.SphereGeometry(BLACK_HOLE_RADIUS, 96, 48)
    const blackHoleMat = new THREE.MeshBasicMaterial({ color: 0x000000 })
    const blackHoleMesh = new THREE.Mesh(blackHoleGeom, blackHoleMat)

    blackHoleMesh.renderOrder = 0
    orbitGroup.add(blackHoleMesh)

    // Warm gold/amber simplex-noise accretion disk
    const diskGeometry = new THREE.RingGeometry(DISK_INNER_RADIUS, DISK_OUTER_RADIUS, 224, 96)
    const diskMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColorHot: { value: new THREE.Color(0xfff6e0) },
            uColorMid1: { value: new THREE.Color(0xf5c469) },
            uColorMid2: { value: new THREE.Color(0xd97a2b) },
            uColorMid3: { value: new THREE.Color(0x8c3a14) },
            uColorOuter: { value: new THREE.Color(0x381709) },
            uNoiseScale: { value: 2.4 },
            uFlowSpeed: { value: 0.65 },
            uDensity: { value: 1.25 },
            uDiskGain: { value: 1 },
            uReveal: { value: 0 }
        },
        vertexShader: DISK_VERTEX_SHADER,
        fragmentShader: DISK_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    })

    // ZXY order applies pitch first, then diagonal screen-space slant (Rz)
    const diskPivot = new THREE.Group()

    diskPivot.rotation.order = 'ZXY'
    diskPivot.rotation.set(DISK_BASE_PITCH, DISK_BASE_YAW, DISK_BASE_SLANT)
    orbitGroup.add(diskPivot)

    const accretionDisk = new THREE.Mesh(diskGeometry, diskMaterial)

    accretionDisk.renderOrder = 1
    diskPivot.add(accretionDisk)

    const celestialScene = createCelestialScene(holeScene, orbitGroup, textureLoader)

    const composer = new EffectComposer(webgl)
    const bgRenderPass = new RenderPass(bgScene, camera)
    const lensingPass = new ShaderPass(LENSING_SHADER)

    // Clear only depth on the active readBuffer before drawing the unwarped black hole on top
    const clearDepthPass = new Pass()

    clearDepthPass.needsSwap = false
    clearDepthPass.render = (renderer, _writeBuffer, readBuffer): void => {
        renderer.setRenderTarget(readBuffer)
        renderer.clearDepth()
    }

    const holeRenderPass = new RenderPass(holeScene, camera)

    holeRenderPass.clear = false

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(128, 128), 0.26, 0.35, 0.85)
    const outputPass = new ShaderPass(OUTPUT_SHADER)

    outputPass.renderToScreen = true
    composer.setPixelRatio(1)
    composer.addPass(bgRenderPass)
    composer.addPass(lensingPass)
    composer.addPass(clearDepthPass)
    composer.addPass(holeRenderPass)
    composer.addPass(bloomPass)
    composer.addPass(outputPass)

    const basis = createBasis()
    const camMatrix = new THREE.Matrix4()
    const camRight = new THREE.Vector3()
    const camUp = new THREE.Vector3()
    const camBack = new THREE.Vector3()
    const holeScreenPos = new THREE.Vector3()
    const currentLookTarget = new THREE.Vector3(0, 0, 0)
    const zeroLookTarget = new THREE.Vector3(0, 0, 0)
    const flightFrom = new THREE.Vector3(0, 0, 0)
    const flightTo = new THREE.Vector3(0, 0, 0)
    let flightElapsed = 0
    let flightDuration = 0
    let flightActive = false
    let flightInitialized = false
    let prevInPlay = false
    const clickRaycaster = new THREE.Raycaster()
    const clickNdc = new THREE.Vector2()
    const clickSphere = new THREE.Sphere()
    let prevTime = 0

    // Interactive drag-to-orbit + subtle cursor parallax
    const orbit = {
        dragging: false,
        lastX: 0,
        lastY: 0,
        targetPitch: 0,
        targetYaw: 0,
        pitch: 0,
        yaw: 0
    }

    const raycastCelestial = (clientX: number, clientY: number, stage: StageId): boolean => {
        const rect = canvas.getBoundingClientRect()

        if (rect.width <= 0 || rect.height <= 0) return false

        clickNdc.set(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -(((clientY - rect.top) / rect.height) * 2 - 1)
        )
        clickRaycaster.setFromCamera(clickNdc, camera)

        const spec = CELESTIAL_SPECS[stage]
        const hitScale = stage === 'blackhole' ? 4.2 : 1.75

        clickSphere.set(spec.position, spec.radius * hitScale)

        return clickRaycaster.ray.intersectsSphere(clickSphere)
    }

    const onPointerDown = (event: PointerEvent): void => {
        if (event.button !== 0) return

        const target = event.target instanceof Element ? event.target : null

        if (target?.closest(INTERACTIVE_SELECTOR)) return

        const bridge = getGameBridge()

        // In Play mode, clicking the celestial body fires immediately on pointerdown
        // so moving the mouse while clicking never drops a click.
        if (bridge.active && bridge.onBodyClick && raycastCelestial(event.clientX, event.clientY, bridge.viewedStage)) {
            bridge.clickPulse = 1
            bridge.onBodyClick(event.clientX, event.clientY)
            orbit.dragging = false

            return
        }

        orbit.dragging = true
        orbit.lastX = event.clientX
        orbit.lastY = event.clientY
    }

    const onPointerMove = (event: PointerEvent): void => {
        if (!orbit.dragging) return

        const dx = event.clientX - orbit.lastX
        const dy = event.clientY - orbit.lastY

        orbit.lastX = event.clientX
        orbit.lastY = event.clientY
        orbit.targetYaw = THREE.MathUtils.clamp(orbit.targetYaw + dx * 0.0045, -1.1, 1.1)
        orbit.targetPitch = THREE.MathUtils.clamp(orbit.targetPitch + dy * 0.0045, -0.75, 0.75)
    }

    const onPointerUp = (): void => {
        orbit.dragging = false
    }

    const onDoubleClick = (event: MouseEvent): void => {
        const target = event.target instanceof Element ? event.target : null

        if (target?.closest(INTERACTIVE_SELECTOR)) return

        orbit.targetPitch = 0
        orbit.targetYaw = 0
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('pointercancel', onPointerUp, { passive: true })
    window.addEventListener('dblclick', onDoubleClick, { passive: true })

    const observer = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(entries => {
            const rect = entries[0].contentRect

            cssWidth = rect.width
            cssHeight = rect.height
        })
        : null

    observer?.observe(canvas)

    const onLost = (event: Event): void => {
        event.preventDefault()
        lost = true
        onFailure()
    }

    canvas.addEventListener('webglcontextlost', onLost)

    const sizeCanvas = (): void => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        let scale = dpr
        const pixels = cssWidth * cssHeight * scale * scale

        if (pixels > maxPixels) scale *= Math.sqrt(maxPixels / pixels)

        const width = Math.max(2, Math.round(cssWidth * scale))
        const height = Math.max(2, Math.round(cssHeight * scale))

        if (currentWidth !== width || currentHeight !== height) {
            currentWidth = width
            currentHeight = height
            webgl.setSize(width, height, false)
            composer.setSize(width, height)
            bloomPass.resolution.set(width, height)
            const aspect = width / Math.max(1, height)

            starMaterial.uniforms.uPixelRatio.value = scale
            lensingPass.uniforms.aspectRatio.value = aspect
            outputPass.uniforms.aspectRatio.value = aspect
        }
    }

    const render = (frame: UniverseFrame): void => {
        if (lost || disposed) return

        sizeCanvas()

        const params = frame.params
        const boost = frame.boost
        const tilt = frame.tilt
        const cameraBasis = computeCamera(params, boost, tilt, currentWidth, currentHeight, basis)

        const timeScale = frame.reducedMotion ? 0.25 : 1
        const simTime = frame.time * timeScale
        const dt = prevTime > 0 ? Math.min(0.05, Math.max(0, simTime - prevTime)) : 0.016

        prevTime = simTime

        const bridge = getGameBridge()

        bridge.clickPulse = Math.max(0, bridge.clickPulse - dt * 2.1)

        const inPlay = frame.view === 'play'

        if (inPlay && !prevInPlay && !bridge.active) {
            syncBridgeStageFromStorage()
        }

        prevInPlay = inPlay

        const desiredTarget = inPlay
            ? CELESTIAL_SPECS[bridge.viewedStage].position
            : zeroLookTarget

        if (!flightInitialized) {
            flightInitialized = true
            currentLookTarget.copy(desiredTarget)
            flightFrom.copy(desiredTarget)
            flightTo.copy(desiredTarget)
            flightActive = false
        }
        else if (flightTo.distanceToSquared(desiredTarget) > 1e-4) {
            if (frame.reducedMotion) {
                currentLookTarget.copy(desiredTarget)
                flightFrom.copy(desiredTarget)
                flightTo.copy(desiredTarget)
                flightActive = false
            }
            else {
                flightFrom.copy(currentLookTarget)
                flightTo.copy(desiredTarget)
                const totalDist = flightFrom.distanceTo(flightTo)

                flightDuration = THREE.MathUtils.clamp(1.05 + totalDist * 0.0022, 1.15, 2.45)
                flightElapsed = 0
                flightActive = true
                orbit.targetPitch = 0
                orbit.targetYaw = 0
            }
        }

        let flightFovBoost = 0

        if (flightActive) {
            flightElapsed = Math.min(flightDuration, flightElapsed + dt)
            const u = flightDuration > 0 ? flightElapsed / flightDuration : 1
            const eased = u * u * u * (u * (u * 6 - 15) + 10)

            currentLookTarget.lerpVectors(flightFrom, flightTo, eased)

            if (!frame.reducedMotion) {
                const totalDist = flightFrom.distanceTo(flightTo)
                const maxBoost = Math.min(9.5, 2.5 + totalDist * 0.012)
                const speedEnvelope = 16 * u * u * (1 - u) * (1 - u)

                flightFovBoost = maxBoost * speedEnvelope
            }

            if (u >= 1) flightActive = false
        }

        // Sync PerspectiveCamera with shared CameraBasis + smooth 3D fly-through target
        const baseFovDeg = (2 * Math.atan(cameraBasis.tanHalf) * 180) / Math.PI

        camera.fov = baseFovDeg + flightFovBoost
        camera.aspect = cameraBasis.aspect
        camera.updateProjectionMatrix()
        camera.projectionMatrix.elements[8] = -cameraBasis.shiftX
        camera.projectionMatrix.elements[9] = -cameraBasis.shiftY
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

        camera.position.set(
            cameraBasis.px + currentLookTarget.x,
            cameraBasis.py + currentLookTarget.y,
            cameraBasis.pz + currentLookTarget.z
        )
        camRight.set(cameraBasis.rx, cameraBasis.ry, cameraBasis.rz)
        camUp.set(cameraBasis.ux, cameraBasis.uy, cameraBasis.uz)
        camBack.set(-cameraBasis.fx, -cameraBasis.fy, -cameraBasis.fz)
        camMatrix.makeBasis(camRight, camUp, camBack)
        camera.quaternion.setFromRotationMatrix(camMatrix)
        camera.updateMatrixWorld()

        // Smoothly apply pointer parallax + drag-to-orbit onto both the black hole and sky backdrop
        // so background stars & Milky Way visibly glide and bend around the Einstein ring
        const pointerYaw = frame.pointerX * frame.pointerPull * 0.14
        const pointerPitch = -frame.pointerY * frame.pointerPull * 0.11
        const follow = 1 - Math.exp(-dt * 6.5)

        orbit.yaw += (orbit.targetYaw + pointerYaw - orbit.yaw) * follow
        orbit.pitch += (orbit.targetPitch + pointerPitch - orbit.pitch) * follow

        orbitGroup.rotation.set(orbit.pitch, orbit.yaw, 0)
        bgGroup.position.copy(currentLookTarget)
        bgGroup.rotation.set(orbit.pitch * 0.85, orbit.yaw * 0.85, 0)

        const showCelestials = inPlay || currentLookTarget.lengthSq() > 0.04

        celestialScene.update(dt, simTime, bridge, showCelestials)

        diskMaterial.uniforms.uTime.value = simTime
        diskMaterial.uniforms.uDiskGain.value = params.disk * (1 + 0.35 * boost + 0.35 * tilt)
        diskMaterial.uniforms.uReveal.value = frame.reveal

        starMaterial.uniforms.uTime.value = simTime
        starMaterial.uniforms.uStarGain.value = params.stars * (0.45 + 0.7 * frame.reveal)
        skyMaterial.opacity = 0.44 * params.stars * (0.25 + 0.75 * frame.reveal)

        eventHorizonMat.uniforms.uTime.value = simTime
        eventHorizonMat.uniforms.uReveal.value = frame.reveal
        eventHorizonMat.uniforms.uBoost.value = boost

        stars.rotation.y += dt * 0.016
        stars.rotation.x += dt * 0.006
        skyMesh.rotation.y += dt * 0.012
        accretionDisk.rotation.z -= dt * 0.18

        holeScreenPos.set(0, 0, 0).project(camera)
        const holeU = (holeScreenPos.x + 1) * 0.5
        const holeV = (holeScreenPos.y + 1) * 0.5

        lensingPass.uniforms.blackHoleScreenPos.value.set(holeU, holeV)
        outputPass.uniforms.blackHoleScreenPos.value.set(holeU, holeV)

        // Compute apparent shadow radius in UV-height space for accurate Einstein-ring lensing
        const apparentShadowUv = THREE.MathUtils.clamp(
            (BLACK_HOLE_RADIUS / Math.max(cameraBasis.distance * cameraBasis.tanHalf, 0.5)) * 0.5,
            0.035,
            0.32
        )

        const holeDist = currentLookTarget.length()
        const holeDistFade = THREE.MathUtils.smoothstep(10 - holeDist, 0, 10)
        const blackHoleFocus = holeScreenPos.z < 1 ? holeDistFade : 0

        lensingPass.uniforms.shadowRadius.value = apparentShadowUv
        lensingPass.uniforms.lensingRadius.value = THREE.MathUtils.clamp(apparentShadowUv * 7.8, 0.52, 0.98)
        lensingPass.uniforms.lensingStrength.value = (1.45 + 0.3 * boost) * frame.reveal * blackHoleFocus
        lensingPass.uniforms.uPointer.value.set(frame.pointerX, frame.pointerY)
        lensingPass.uniforms.uPointerPull.value = frame.reducedMotion ? 0 : frame.pointerPull

        outputPass.uniforms.shadowRadius.value = apparentShadowUv
        outputPass.uniforms.uExposure.value = 1.12 * params.exposure * (1 + 0.12 * boost + 0.1 * tilt)
        outputPass.uniforms.uReveal.value = frame.reveal
        outputPass.uniforms.uPhotonRingGain.value = blackHoleFocus

        bloomPass.strength = 0.26 + 0.1 * boost

        composer.render()
    }

    const dispose = (): void => {
        disposed = true
        observer?.disconnect()
        canvas.removeEventListener('webglcontextlost', onLost)
        window.removeEventListener('pointerdown', onPointerDown)
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', onPointerUp)
        window.removeEventListener('pointercancel', onPointerUp)
        window.removeEventListener('dblclick', onDoubleClick)
        starGeometry.dispose()
        starMaterial.dispose()
        skyGeometry.dispose()
        skyMaterial.dispose()
        skyTexture?.dispose()
        eventHorizonGeom.dispose()
        eventHorizonMat.dispose()
        blackHoleGeom.dispose()
        blackHoleMat.dispose()
        diskGeometry.dispose()
        diskMaterial.dispose()
        celestialScene.dispose()
        bloomPass.dispose()
        composer.dispose()
        webgl.dispose()
    }

    return { render, dispose }
}
