import type { StageId } from '@/lib/game/types'
import type { GameBridgeState } from '@/lib/universe/game-bridge'

import * as THREE from 'three'
import { assetUrl } from '@/lib/utils'
import { createSunAssembly } from '@/lib/universe/sun-assembly'
import { createUpgradeModelsLayer } from '@/lib/universe/upgrade-models'

export interface CelestialBodySpec {
    id: StageId
    position: THREE.Vector3
    radius: number
    cameraDistance: number
}

export const CELESTIAL_SPECS: Record<StageId, CelestialBodySpec> = {
    earth: {
        id: 'earth',
        position: new THREE.Vector3(-1400, 0, -320),
        radius: 2.2,
        cameraDistance: 7.4
    },
    moon: {
        id: 'moon',
        position: new THREE.Vector3(-1120, 42, -240),
        radius: 1.65,
        cameraDistance: 5.8
    },
    mars: {
        id: 'mars',
        position: new THREE.Vector3(-820, -48, -160),
        radius: 1.95,
        cameraDistance: 6.6
    },
    sun: {
        id: 'sun',
        position: new THREE.Vector3(-500, 35, -85),
        radius: 2.55,
        cameraDistance: 8.6
    },
    blackhole: {
        id: 'blackhole',
        position: new THREE.Vector3(0, 0, 0),
        radius: 1.5,
        cameraDistance: 15.5
    }
}

const PLANET_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vViewPos;
varying vec3 vLocalPos;

void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
}
`

const PLANET_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform float uHasMap;
uniform sampler2D uNightMap;
uniform float uHasNightMap;
uniform vec3 uSunDir;
uniform vec3 uAtmosphereColor;
uniform vec3 uAccentColor;
uniform float uNightLights;
uniform float uClickPulse;
uniform float uTime;
uniform float uBumpStrength;
uniform float uStability;
uniform float uRelationsNorm;

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vViewPos;
varying vec3 vLocalPos;

float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

void main() {
    vec3 texColor = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : vec3(0.45);
    float luma = dot(texColor, vec3(0.299, 0.587, 0.114));

    // Micro-relief perturbation from texture luminance gradient
    vec3 n = normalize(vNormalWorld);
    float dLx = dFdx(luma);
    float dLy = dFdy(luma);
    n = normalize(n - vec3(dLx, dLy, 0.0) * uBumpStrength);

    vec3 lightDir = normalize(uSunDir);
    float ndl = dot(n, lightDir);
    float diffuse = smoothstep(-0.12, 0.85, ndl);

    // Subtle warm bounce on the dark hemisphere so silhouettes stay readable
    vec3 nightBase = texColor * 0.045;
    vec3 dayLit = texColor * (0.16 + 1.15 * diffuse);

    vec3 viewDir = normalize(-vViewPos);
    vec3 viewNormal = normalize(mat3(viewMatrix) * vNormalWorld);
    float fresnel = pow(clamp(1.0 - abs(dot(viewNormal, viewDir)), 0.0, 1.0), 3.2);

    // Atmosphere rim tints slightly toward ember if biosphere stability is critical
    vec3 rimCol = mix(vec3(0.86, 0.34, 0.18), uAtmosphereColor, smoothstep(0.0, 55.0, uStability));
    vec3 col = mix(nightBase, dayLit, diffuse) + rimCol * fresnel * (0.42 + 0.55 * max(ndl, 0.0) + 0.35 * uClickPulse);

    // Night-side city / settlement lights driven by built structures
    if (uNightLights > 0.01) {
        float nightMask = smoothstep(0.12, -0.25, ndl);
        vec3 lightTint = uRelationsNorm >= 0.0 ? vec3(1.0, 0.82, 0.45) : vec3(0.95, 0.44, 0.24);
        if (uHasNightMap > 0.5) {
            vec3 nightTex = texture2D(uNightMap, vUv).rgb;
            vec3 tinted = mix(nightTex, lightTint * max(nightTex.r, nightTex.g), 0.4);
            col += tinted * nightMask * min(1.35, uNightLights * 1.1);
        } else {
            float gridNoise = hash(floor(vLocalPos * 26.0));
            float speck = smoothstep(0.88 - min(0.32, uNightLights * 0.15), 0.99, gridNoise);
            col += lightTint * speck * nightMask * uNightLights * 0.9;
        }
    }

    // Tactile click energy wave sweeping across latitude
    if (uClickPulse > 0.005) {
        float wave = exp(-pow((vUv.y - (1.0 - uClickPulse)) * 7.5, 2.0));
        col += uAccentColor * wave * uClickPulse * 0.65;
    }

    gl_FragColor = vec4(col, 1.0);
}
`

const ATMOSPHERE_VERTEX_SHADER = `
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
}
`

const ATMOSPHERE_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uClickPulse;
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    vec3 viewDir = normalize(-vViewPos);
    float fresnel = pow(clamp(1.0 - abs(dot(normalize(vViewNormal), viewDir)), 0.0, 1.0), 2.8);
    float alpha = fresnel * (uIntensity + 0.25 * uClickPulse);
    gl_FragColor = vec4(uColor * (1.2 + 0.4 * uClickPulse), clamp(alpha, 0.0, 0.85));
}
`

const CLOUD_VERTEX_SHADER = `
varying vec3 vNormalWorld;
varying vec3 vLocalDir;

void main() {
    vLocalDir = normalize(position);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const CLOUD_FRAGMENT_SHADER = `
uniform vec3 uSunDir;
uniform float uTime;

varying vec3 vNormalWorld;
varying vec3 vLocalDir;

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

float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
        v += a * snoise(p);
        p *= 2.08;
        a *= 0.5;
    }
    return v;
}

void main() {
    vec3 dir = normalize(vLocalDir);
    vec3 swirl = vec3(dir.x * 2.4, dir.y * 3.8, dir.z * 2.4);
    float warp = snoise(swirl * 1.1 + vec3(uTime * 0.012, 0.0, -uTime * 0.009));
    float density = fbm3(swirl * 1.45 + vec3(warp * 0.55) + vec3(uTime * 0.015, 0.0, 0.0)) * 0.5 + 0.5;
    float clouds = smoothstep(0.50, 0.78, density);

    float ndl = dot(normalize(vNormalWorld), normalize(uSunDir));
    float dayLit = smoothstep(-0.15, 0.65, ndl);
    vec3 col = mix(vec3(0.06, 0.07, 0.1), vec3(0.95, 0.94, 0.92), dayLit);

    gl_FragColor = vec4(col, clouds * (0.14 + 0.42 * dayLit));
}
`

const BEAM_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
}
`

const BEAM_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform float uTime;
uniform float uClickPulse;
uniform float uOpacity;

varying vec2 vUv;
varying vec3 vViewNormal;
varying vec3 vViewPos;

void main() {
    // vUv.y = 0 at Moon surface emitter, 1 at far end in deep space
    vec3 viewDir = normalize(-vViewPos);
    float core = pow(abs(dot(normalize(vViewNormal), viewDir)), 1.65);

    // Smooth entry right off the lunar surface, seamless dissolve into space
    float startFade = smoothstep(0.0, 0.04, vUv.y);
    float endFade = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.9) * smoothstep(1.0, 0.72, vUv.y);

    // Traveling microwave energy packets moving from Moon toward Earth
    float travel = 0.72 + 0.28 * sin(vUv.y * 26.0 - uTime * 7.5);
    float emitterGlow = exp(-vUv.y * 14.0) * 0.75;

    float alpha = (core * startFade * endFade * travel + core * emitterGlow) * uOpacity * (1.0 + 0.65 * uClickPulse);
    vec3 col = mix(uColor, vec3(1.0, 0.96, 0.86), clamp(core * 0.55 + emitterGlow * 0.6, 0.0, 1.0));

    gl_FragColor = vec4(col * (1.1 + 0.5 * uClickPulse), clamp(alpha, 0.0, 0.9));
}
`

export interface CelestialScene {
    update: (dt: number, simTime: number, bridge: GameBridgeState, showCelestials?: boolean) => void
    setVisible: (visible: boolean) => void
    dispose: () => void
}

const createOrbitalRing = (radius: number, tiltX: number, tiltZ: number, color: number): THREE.LineLoop => {
    const segments = 96
    const positions = new Float32Array(segments * 3)

    for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2
        positions[i * 3] = Math.cos(a) * radius
        positions[i * 3 + 1] = 0
        positions[i * 3 + 2] = Math.sin(a) * radius
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.38
    })

    const line = new THREE.LineLoop(geom, mat)
    line.rotation.set(tiltX, 0, tiltZ)

    return line
}

export const createCelestialScene = (
    holeScene: THREE.Scene,
    blackHoleOrbitGroup: THREE.Group,
    textureLoader: THREE.TextureLoader
): CelestialScene => {
    const root = new THREE.Group()
    root.visible = false
    holeScene.add(root)

    const disposables: Array<{ dispose: () => void }> = []
    const textures: Array<THREE.Texture> = []
    let disposed = false

    const loadPlanetTexture = (url: string, mat: THREE.ShaderMaterial): void => {
        textureLoader.load(url, tex => {
            if (disposed) {
                tex.dispose()
                return
            }

            tex.colorSpace = THREE.SRGBColorSpace
            tex.wrapS = THREE.RepeatWrapping
            tex.wrapT = THREE.ClampToEdgeWrapping
            tex.needsUpdate = true
            textures.push(tex)
            mat.uniforms.uMap.value = tex
            mat.uniforms.uHasMap.value = 1
            mat.needsUpdate = true
        })
    }

    const sunDir = new THREE.Vector3(0.82, 0.35, 0.62).normalize()

    // 3-point lighting for PBR GLB upgrade models (ShaderMaterial planets/sun/disk ignore Three.js lights)
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.8)
    keyLight.position.set(82, 35, 62)
    const rimLight = new THREE.DirectionalLight(0xf5a84b, 0.95)
    rimLight.position.set(-60, -25, -75)
    const fillLight = new THREE.HemisphereLight(0xa8c4e8, 0x3a2414, 0.95)
    root.add(keyLight, rimLight, fillLight)
    disposables.push(keyLight, rimLight, fillLight)

    const sphereGeom = new THREE.SphereGeometry(1, 64, 48)
    disposables.push(sphereGeom)

    const earthAtmoHealthyColor = new THREE.Color(0x7cb8f0)
    const earthAtmoCriticalColor = new THREE.Color(0xd9562e)
    const earthPulseHealthyColor = new THREE.Color(0x8cc8ff)

    // Earth
    const earthGroup = new THREE.Group()
    earthGroup.position.copy(CELESTIAL_SPECS.earth.position)
    root.add(earthGroup)

    const earthMat = new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: null },
            uHasMap: { value: 0 },
            uNightMap: { value: null },
            uHasNightMap: { value: 0 },
            uSunDir: { value: sunDir },
            uAtmosphereColor: { value: new THREE.Color(0x9bc4e8) },
            uAccentColor: { value: earthPulseHealthyColor.clone() },
            uNightLights: { value: 0 },
            uClickPulse: { value: 0 },
            uTime: { value: 0 },
            uBumpStrength: { value: 1.6 },
            uStability: { value: 100 },
            uRelationsNorm: { value: 0 }
        },
        vertexShader: PLANET_VERTEX_SHADER,
        fragmentShader: PLANET_FRAGMENT_SHADER
    })
    loadPlanetTexture(assetUrl('/textures/planets/earth.jpg'), earthMat)
    textureLoader.load(assetUrl('/textures/planets/earth-lights.png'), tex => {
        if (disposed) {
            tex.dispose()
            return
        }
        tex.colorSpace = THREE.SRGBColorSpace
        tex.wrapS = THREE.RepeatWrapping
        tex.wrapT = THREE.ClampToEdgeWrapping
        tex.needsUpdate = true
        textures.push(tex)
        earthMat.uniforms.uNightMap.value = tex
        earthMat.uniforms.uHasNightMap.value = 1
        earthMat.needsUpdate = true
    })
    disposables.push(earthMat)

    const earthMesh = new THREE.Mesh(sphereGeom, earthMat)
    earthMesh.scale.setScalar(CELESTIAL_SPECS.earth.radius)
    earthGroup.add(earthMesh)

    const earthCloudsMat = new THREE.ShaderMaterial({
        uniforms: {
            uSunDir: { value: sunDir },
            uTime: { value: 0 }
        },
        vertexShader: CLOUD_VERTEX_SHADER,
        fragmentShader: CLOUD_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false
    })
    disposables.push(earthCloudsMat)
    const earthCloudsMesh = new THREE.Mesh(sphereGeom, earthCloudsMat)
    earthCloudsMesh.scale.setScalar(CELESTIAL_SPECS.earth.radius * 1.018)
    earthGroup.add(earthCloudsMesh)

    const earthSurfaceGroup = new THREE.Group()
    earthGroup.add(earthSurfaceGroup)

    const earthAtmoMat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: earthAtmoHealthyColor.clone() },
            uIntensity: { value: 0.42 },
            uClickPulse: { value: 0 }
        },
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    })
    disposables.push(earthAtmoMat)
    const earthAtmo = new THREE.Mesh(sphereGeom, earthAtmoMat)
    earthAtmo.scale.setScalar(CELESTIAL_SPECS.earth.radius * 1.075)
    earthGroup.add(earthAtmo)

    const earthRing1 = createOrbitalRing(2.9, 0.35, 0.2, 0xe2a856)
    const earthRing2 = createOrbitalRing(3.35, -0.5, 0.45, 0x9ab4d4)
    earthRing1.visible = false
    earthRing2.visible = false
    earthGroup.add(earthRing1, earthRing2)
    disposables.push(earthRing1.geometry, earthRing1.material as THREE.Material, earthRing2.geometry, earthRing2.material as THREE.Material)

    // Moon
    const moonGroup = new THREE.Group()
    moonGroup.position.copy(CELESTIAL_SPECS.moon.position)
    root.add(moonGroup)

    const moonMat = new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: null },
            uHasMap: { value: 0 },
            uNightMap: { value: null },
            uHasNightMap: { value: 0 },
            uSunDir: { value: sunDir },
            uAtmosphereColor: { value: new THREE.Color(0xc8c0b4) },
            uAccentColor: { value: new THREE.Color(0xcfd4dc) },
            uNightLights: { value: 0 },
            uClickPulse: { value: 0 },
            uTime: { value: 0 },
            uBumpStrength: { value: 2.8 },
            uStability: { value: 100 },
            uRelationsNorm: { value: 0 }
        },
        vertexShader: PLANET_VERTEX_SHADER,
        fragmentShader: PLANET_FRAGMENT_SHADER
    })
    loadPlanetTexture(assetUrl('/textures/planets/moon.jpg'), moonMat)
    disposables.push(moonMat)

    const moonMesh = new THREE.Mesh(sphereGeom, moonMat)
    moonMesh.scale.setScalar(CELESTIAL_SPECS.moon.radius)
    moonGroup.add(moonMesh)

    const moonSurfaceGroup = new THREE.Group()
    moonGroup.add(moonSurfaceGroup)

    const moonRing = createOrbitalRing(2.2, 0.25, -0.3, 0xd8cbb8)
    moonRing.visible = false
    moonGroup.add(moonRing)
    disposables.push(moonRing.geometry, moonRing.material as THREE.Material)

    // Volumetric microwave power beam anchored cleanly on the Moon's surface pointing toward Earth
    const beamLength = 18
    const beamDir = CELESTIAL_SPECS.earth.position.clone().sub(CELESTIAL_SPECS.moon.position).normalize()
    const beamGeom = new THREE.CylinderGeometry(0.14, 0.032, beamLength, 24, 1, true)
    // Shift geometry so local y=0 is the exact Moon surface emitter and +Y extends toward Earth
    beamGeom.translate(0, beamLength * 0.5, 0)
    const beamMat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(0xf5c469) },
            uTime: { value: 0 },
            uClickPulse: { value: 0 },
            uOpacity: { value: 0.42 }
        },
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    })
    const moonBeam = new THREE.Mesh(beamGeom, beamMat)
    moonBeam.position.copy(beamDir).multiplyScalar(CELESTIAL_SPECS.moon.radius * 0.985)
    moonBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir)
    moonBeam.visible = false
    moonGroup.add(moonBeam)

    // Subtle surface emitter halo where the beam originates on the Moon
    const emitterGeom = new THREE.RingGeometry(0.02, 0.13, 24)
    const emitterMat = new THREE.MeshBasicMaterial({
        color: 0xffe4a8,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    })
    const moonBeamEmitter = new THREE.Mesh(emitterGeom, emitterMat)
    moonBeamEmitter.position.copy(beamDir).multiplyScalar(CELESTIAL_SPECS.moon.radius * 1.008)
    moonBeamEmitter.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beamDir)
    moonBeamEmitter.visible = false
    moonGroup.add(moonBeamEmitter)
    disposables.push(beamGeom, beamMat, emitterGeom, emitterMat)

    // Mars
    const marsGroup = new THREE.Group()
    marsGroup.position.copy(CELESTIAL_SPECS.mars.position)
    root.add(marsGroup)

    const marsMat = new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: null },
            uHasMap: { value: 0 },
            uNightMap: { value: null },
            uHasNightMap: { value: 0 },
            uSunDir: { value: sunDir },
            uAtmosphereColor: { value: new THREE.Color(0xd96b38) },
            uAccentColor: { value: new THREE.Color(0xf5c469) },
            uNightLights: { value: 0 },
            uClickPulse: { value: 0 },
            uTime: { value: 0 },
            uBumpStrength: { value: 2.3 },
            uStability: { value: 78 },
            uRelationsNorm: { value: 0 }
        },
        vertexShader: PLANET_VERTEX_SHADER,
        fragmentShader: PLANET_FRAGMENT_SHADER
    })
    loadPlanetTexture(assetUrl('/textures/planets/mars.png'), marsMat)
    disposables.push(marsMat)

    const marsMesh = new THREE.Mesh(sphereGeom, marsMat)
    marsMesh.scale.setScalar(CELESTIAL_SPECS.mars.radius)
    marsGroup.add(marsMesh)

    const marsSurfaceGroup = new THREE.Group()
    marsGroup.add(marsSurfaceGroup)

    const marsAtmoMat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(0xd96b38) },
            uIntensity: { value: 0.4 },
            uClickPulse: { value: 0 }
        },
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    })
    disposables.push(marsAtmoMat)
    const marsAtmo = new THREE.Mesh(sphereGeom, marsAtmoMat)
    marsAtmo.scale.setScalar(CELESTIAL_SPECS.mars.radius * 1.07)
    marsGroup.add(marsAtmo)

    const marsRing = createOrbitalRing(2.65, -0.4, 0.25, 0xd97a2b)
    marsRing.visible = false
    marsGroup.add(marsRing)
    disposables.push(marsRing.geometry, marsRing.material as THREE.Material)

    // Sun
    const sunGroup = new THREE.Group()
    sunGroup.position.copy(CELESTIAL_SPECS.sun.position)
    root.add(sunGroup)

    const sunAssembly = createSunAssembly(CELESTIAL_SPECS.sun.radius)
    sunGroup.add(sunAssembly.group)
    disposables.push(sunAssembly)

    const sunDysonRing1 = createOrbitalRing(3.55, 0.55, 0.3, 0xf5c469)
    const sunDysonRing2 = createOrbitalRing(3.9, -0.65, -0.4, 0xd97a2b)
    sunDysonRing1.visible = false
    sunDysonRing2.visible = false
    sunGroup.add(sunDysonRing1, sunDysonRing2)
    disposables.push(sunDysonRing1.geometry, sunDysonRing1.material as THREE.Material, sunDysonRing2.geometry, sunDysonRing2.material as THREE.Material)

    // Black hole structures (mounted on blackHoleOrbitGroup)
    const bhStructuresGroup = new THREE.Group()
    bhStructuresGroup.visible = false
    blackHoleOrbitGroup.add(bhStructuresGroup)

    const bhRing1 = createOrbitalRing(8.1, 0.45, -0.28, 0xf5c469)
    const bhRing2 = createOrbitalRing(8.8, -0.35, 0.5, 0x9ab4d4)
    bhStructuresGroup.add(bhRing1, bhRing2)
    disposables.push(bhRing1.geometry, bhRing1.material as THREE.Material, bhRing2.geometry, bhRing2.material as THREE.Material)

    const upgradeModels = createUpgradeModelsLayer({
        earthSurface: earthSurfaceGroup,
        earthOrbit: earthGroup,
        moonSurface: moonSurfaceGroup,
        moonOrbit: moonGroup,
        marsSurface: marsSurfaceGroup,
        marsOrbit: marsGroup,
        sunOrbit: sunGroup,
        blackholeOrbit: bhStructuresGroup
    })

    const update = (dt: number, simTime: number, bridge: GameBridgeState, showCelestials = bridge.active): void => {
        if (!showCelestials) {
            root.visible = false
            bhStructuresGroup.visible = false
            return
        }

        root.visible = true
        const pulse = bridge.clickPulse
        const relNorm = bridge.relations / 100

        // Gentle planetary axial rotation
        earthMesh.rotation.y += dt * 0.055
        earthCloudsMesh.rotation.y += dt * 0.072
        earthCloudsMat.uniforms.uTime.value = simTime
        moonMesh.rotation.y += dt * 0.025
        marsMesh.rotation.y += dt * 0.045
        earthSurfaceGroup.rotation.y = earthMesh.rotation.y
        moonSurfaceGroup.rotation.y = moonMesh.rotation.y
        marsSurfaceGroup.rotation.y = marsMesh.rotation.y

        // Earth uniforms & structures
        const earthCount = bridge.structureCounts.earth ?? 0
        earthMat.uniforms.uClickPulse.value = pulse
        earthMat.uniforms.uTime.value = simTime
        earthMat.uniforms.uStability.value = bridge.stability
        earthMat.uniforms.uRelationsNorm.value = relNorm
        earthMat.uniforms.uNightLights.value = Math.min(1.8, earthCount * 0.07)
        earthAtmoMat.uniforms.uClickPulse.value = pulse
        const earthDanger = THREE.MathUtils.clamp((55 - bridge.stability) / 55, 0, 1)
        earthAtmoMat.uniforms.uColor.value.copy(earthAtmoHealthyColor).lerp(earthAtmoCriticalColor, earthDanger)
        earthMat.uniforms.uAccentColor.value.copy(earthPulseHealthyColor).lerp(earthAtmoCriticalColor, earthDanger)
        const earthOrbitCount = bridge.upgradeCounts['earth-four-day'] ?? 0
        earthRing1.visible = earthOrbitCount >= 1
        earthRing2.visible = earthOrbitCount >= 5
        earthRing1.rotation.y += dt * 0.08
        earthRing2.rotation.y -= dt * 0.06

        // Moon uniforms & structures
        const moonOrbitCount = bridge.upgradeCounts['moon-toll-sats'] ?? 0
        moonMat.uniforms.uClickPulse.value = pulse
        moonMat.uniforms.uTime.value = simTime
        moonRing.visible = moonOrbitCount >= 1
        moonRing.rotation.y += dt * 0.09
        const beamActive = (bridge.upgradeCounts['moon-free-beam'] ?? 0) > 0 || (bridge.upgradeCounts['moon-toll-sats'] ?? 0) > 0
        moonBeam.visible = beamActive
        moonBeamEmitter.visible = beamActive
        if (beamActive) {
            beamMat.uniforms.uTime.value = simTime
            beamMat.uniforms.uClickPulse.value = pulse
            beamMat.uniforms.uOpacity.value = 0.36 + 0.08 * Math.sin(simTime * 2.6)
            emitterMat.opacity = 0.45 + 0.15 * Math.sin(simTime * 3.5) + 0.25 * pulse
        }

        // Mars uniforms & structures
        const marsCount = bridge.structureCounts.mars ?? 0
        const marsOrbitCount = (bridge.upgradeCounts['mars-orbital-security'] ?? 0) + (bridge.upgradeCounts['mars-soletta'] ?? 0)
        marsMat.uniforms.uClickPulse.value = pulse
        marsMat.uniforms.uTime.value = simTime
        marsMat.uniforms.uStability.value = bridge.stability
        marsMat.uniforms.uRelationsNorm.value = relNorm
        marsMat.uniforms.uNightLights.value = Math.min(1.6, marsCount * 0.09)
        marsAtmoMat.uniforms.uClickPulse.value = pulse
        marsRing.visible = marsOrbitCount >= 1
        marsRing.rotation.y -= dt * 0.07

        // Sun uniforms, solar flares & Dyson Swarm
        const sunCount = bridge.structureCounts.sun ?? 0
        sunAssembly.update(dt, simTime, pulse)

        sunDysonRing1.visible = sunCount >= 4
        sunDysonRing2.visible = sunCount >= 9
        sunDysonRing1.rotation.y += dt * 0.07
        sunDysonRing2.rotation.x += dt * 0.05

        // Black Hole Stage V Penrose Structures
        const bhCount = bridge.structureCounts.blackhole ?? 0
        bhStructuresGroup.visible = bhCount > 0
        if (bhCount > 0) {
            bhRing1.rotation.y += dt * 0.12
            bhRing2.rotation.y -= dt * 0.09
        }

        upgradeModels.update(dt, simTime, bridge)
    }

    const setVisible = (visible: boolean): void => {
        root.visible = visible
        if (!visible) bhStructuresGroup.visible = false
    }

    const dispose = (): void => {
        disposed = true
        upgradeModels.dispose()
        holeScene.remove(root)
        blackHoleOrbitGroup.remove(bhStructuresGroup)
        for (const t of textures) t.dispose()
        for (const d of disposables) d.dispose()
    }

    return { update, setVisible, dispose }
}
