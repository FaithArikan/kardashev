import * as THREE from 'three'

export interface SunAssembly {
    group: THREE.Group
    update: (dt: number, simTime: number, clickPulse: number) => void
    dispose: () => void
}

const SIMPLEX_3D_GLSL = `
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
    float val = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    for (int i = 0; i < 3; i++) {
        val += amp * snoise(p * freq);
        freq *= 2.03;
        amp *= 0.5;
    }
    return val;
}

float fbm4(vec3 p) {
    float val = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    for (int i = 0; i < 4; i++) {
        val += amp * snoise(p * freq);
        freq *= 2.05;
        amp *= 0.5;
    }
    return val;
}
`

const SUN_SURFACE_VERTEX_SHADER = `
uniform float uTime;
uniform float uRadius;
varying vec3 vLocalDir;
varying vec3 vViewNormal;
varying vec3 vViewPos;

${SIMPLEX_3D_GLSL}

void main() {
    vec3 dir = normalize(position);
    vLocalDir = dir;

    // Subtle convective boiling relief along the silhouette
    float boil = snoise(dir * 5.5 + vec3(uTime * 0.16, -uTime * 0.12, uTime * 0.14));
    float fineBoil = snoise(dir * 13.0 - vec3(uTime * 0.28, uTime * 0.21, -uTime * 0.19));
    vec3 displaced = position + normal * (uRadius * 0.008 * (boil * 0.7 + fineBoil * 0.3));

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
}
`

const SUN_SURFACE_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uClickPulse;
varying vec3 vLocalDir;
varying vec3 vViewNormal;
varying vec3 vViewPos;

${SIMPLEX_3D_GLSL}

void main() {
    float t = uTime * 0.16;
    vec3 dir = normalize(vLocalDir);

    // Dual-vector domain warping for in-place churning convection (no uniform UV slide)
    vec3 pBase = dir * 2.8;
    vec3 q = vec3(
        snoise(pBase + vec3(0.0, t * 0.7, -t * 0.5)),
        snoise(pBase + vec3(5.2, -t * 0.6, t * 0.8)),
        snoise(pBase + vec3(-3.7, t * 0.5, t * 0.6))
    );
    vec3 r = vec3(
        snoise(pBase * 1.9 + q * 1.35 + vec3(t * 0.9, -t * 0.4, 1.7)),
        snoise(pBase * 1.9 + q * 1.35 + vec3(-t * 0.5, t * 0.85, 8.3)),
        snoise(pBase * 1.9 + q * 1.35 + vec3(t * 0.4, t * 0.6, -4.1))
    );
    vec3 warped = dir * 3.1 + q * 0.65 + r * 0.35;

    // Large supergranulation plasma eddies
    float superGran = fbm3(warped * 1.35) * 0.5 + 0.5;

    // Crisp cellular convective granulation (bright rising plumes, dark intergranular lanes)
    float cell1 = 1.0 - abs(snoise(warped * 9.5 + vec3(t * 0.45, -t * 0.35, t * 0.3)));
    float cell2 = 1.0 - abs(snoise(warped * 21.0 - vec3(t * 0.6, t * 0.5, -t * 0.45)));
    float granulation = pow(clamp(cell1, 0.0, 1.0), 1.6) * 0.72 + pow(clamp(cell2, 0.0, 1.0), 1.5) * 0.28;

    // Active magnetic regions biased toward mid-latitudes (sunspots + bright faculae)
    float latBias = 1.0 - abs(dir.y) * 0.45;
    float magField = (fbm4(dir * 2.4 + q * 0.45 + vec3(0.0, t * 0.12, 0.0)) * 0.5 + 0.5) * latBias;
    float umbra = 1.0 - smoothstep(0.16, 0.29, magField);
    float penumbra = (1.0 - smoothstep(0.24, 0.38, magField)) * (1.0 - umbra);
    float faculaeRing = smoothstep(0.27, 0.39, magField) * (1.0 - smoothstep(0.39, 0.52, magField));
    float faculaePeak = smoothstep(0.64, 0.86, magField + superGran * 0.22);
    float faculae = clamp(faculaeRing * 0.85 + faculaePeak * 1.15, 0.0, 1.3);

    // Combine thermal intensity
    float heat = mix(superGran, granulation, 0.58);
    heat = clamp(heat * (1.0 - umbra * 0.88 - penumbra * 0.48) + faculae * 0.55, 0.0, 1.6);

    // HDR thermal blackbody ramp (--umber -> --ember -> --corona -> --flare -> white-gold HDR)
    vec3 colUmbra = vec3(0.08, 0.012, 0.002);
    vec3 colLane = vec3(0.45, 0.075, 0.008);
    vec3 colPhoto = vec3(0.92, 0.28, 0.032);
    vec3 colGranule = vec3(1.38, 0.72, 0.18);
    vec3 colFacula = vec3(2.15, 1.58, 0.78);

    vec3 col = mix(colUmbra, colLane, smoothstep(0.04, 0.24, heat));
    col = mix(col, colPhoto, smoothstep(0.24, 0.56, heat));
    col = mix(col, colGranule, smoothstep(0.56, 0.92, heat));
    col = mix(col, colFacula, smoothstep(0.92, 1.38, heat));

    // Fibrous penumbral filaments around sunspots
    float penumbraFibers = 0.65 + 0.35 * sin(snoise(warped * 18.0) * 8.0);
    col = mix(col, col * penumbraFibers, penumbra * 0.65);

    // Wavelength-dependent Eddington limb darkening (blue darkens most, red darkens least)
    vec3 viewDir = normalize(-vViewPos);
    float mu = clamp(dot(normalize(vViewNormal), viewDir), 0.0, 1.0);
    vec3 limbDark = 1.0 - vec3(0.50, 0.72, 0.88) * (1.0 - pow(mu, 0.58));
    col *= limbDark;

    // Thin turbulent chromospheric rim bridging seamlessly into the outer corona
    float rimNoise = 0.6 + 0.4 * snoise(dir * 16.0 - vec3(0.0, t * 1.4, 0.0));
    float chromoRim = pow(1.0 - mu, 5.2) * rimNoise;
    col += vec3(1.55, 0.52, 0.10) * chromoRim * (0.75 + 0.65 * uClickPulse);

    // Click pulse energizes active faculae without washing out contrast
    col *= 1.0 + uClickPulse * (0.14 + 0.35 * faculae);

    gl_FragColor = vec4(col, 1.0);
}
`

const SUN_CORONA_VERTEX_SHADER = `
uniform float uBillboardRadius;
varying vec3 vViewPos;
varying vec3 vSunCenterView;
varying vec3 vRotX;
varying vec3 vRotY;
varying vec3 vRotZ;

void main() {
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 mvPos = mvCenter + vec4(position.xy * uBillboardRadius, 0.0, 0.0);

    vViewPos = mvPos.xyz;
    vSunCenterView = mvCenter.xyz;
    vRotX = normalize(modelViewMatrix[0].xyz);
    vRotY = normalize(modelViewMatrix[1].xyz);
    vRotZ = normalize(modelViewMatrix[2].xyz);

    gl_Position = projectionMatrix * mvPos;
}
`

const SUN_CORONA_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uSunRadius;
uniform float uSunSpin;
uniform float uClickPulse;

varying vec3 vViewPos;
varying vec3 vSunCenterView;
varying vec3 vRotX;
varying vec3 vRotY;
varying vec3 vRotZ;

${SIMPLEX_3D_GLSL}

void main() {
    // Exact analytical perspective ray-sphere closest approach
    vec3 rd = normalize(vViewPos);
    float tClosest = dot(vSunCenterView, rd);
    if (tClosest <= 0.0) discard;

    vec3 closestVec = rd * tClosest - vSunCenterView;
    float rNorm = length(closestVec) / uSunRadius;
    if (rNorm > 3.15) discard;

    // Map closest approach vector back into sun-local 3D space and co-rotate with sunBodyGroup
    vec3 localVec = vec3(
        dot(closestVec, vRotX),
        dot(closestVec, vRotY),
        dot(closestVec, vRotZ)
    );
    float c = cos(-uSunSpin);
    float s = sin(-uSunSpin);
    vec3 spunVec = vec3(
        localVec.x * c + localVec.z * s,
        localVec.y,
        -localVec.x * s + localVec.z * c
    );
    vec3 dir3D = normalize(spunVec + vec3(0.0001));

    float h = max(rNorm - 0.99, 0.0);
    float quadFade = smoothstep(2.15, 0.35, h);
    float t = uTime;

    // 1. Fiery chromospheric rim & turbulent spicules close to the limb
    float spiculeNoise = snoise(dir3D * 13.0 - dir3D * (t * 0.45));
    float spiculeFine = snoise(dir3D * 25.0 - dir3D * (t * 0.72));
    float spicules = (0.55 + 0.45 * (spiculeNoise * 0.65 + spiculeFine * 0.35));
    float chromoBand = (exp(-h * 26.0) * 0.95 + exp(-h * 12.0) * 0.42) * spicules;

    // 2. Volumetric coronal helmet streamers & radial plasma plumes
    vec3 streamCoord = dir3D * 3.4 - dir3D * (h * 1.8 - t * 0.16);
    float warp = snoise(streamCoord * 1.4 + vec3(t * 0.08));
    float stream1 = fbm3(dir3D * 3.6 + vec3(warp * 0.55) - dir3D * (h * 2.1 - t * 0.22));
    float stream2 = snoise(dir3D * 7.4 - dir3D * (h * 2.8 - t * 0.34));
    float streamers = pow(clamp(stream1 * 0.5 + 0.5, 0.0, 1.0), 1.55) * (0.65 + 0.35 * stream2);
    float streamerMask = exp(-h * 3.8) * streamers;

    // 3. Localized eruptive limb flare tongues
    float tongueNoise = max(0.0, snoise(dir3D * 4.8 + vec3(0.0, t * 0.18, -t * 0.14) - dir3D * (h * 1.4)));
    float tongues = pow(tongueNoise, 2.7) * exp(-h * 6.8) * 1.15;

    // 4. Soft atmospheric scatter halo + restrained pulse glare
    float scatterHalo = 0.075 / pow(h + 0.38, 2.5);
    float pulseGlare = (0.03 / pow(h + 0.26, 2.0)) * uClickPulse;

    // Radial thermal color transition: white-gold chromosphere -> fiery amber -> deep crimson-ember
    vec3 colChromo = vec3(1.55, 0.78, 0.24);
    vec3 colMid = vec3(1.10, 0.36, 0.055);
    vec3 colOuter = vec3(0.58, 0.11, 0.018);

    vec3 coronaTint = mix(colChromo, colMid, smoothstep(0.0, 0.35, h));
    coronaTint = mix(coronaTint, colOuter, smoothstep(0.35, 1.35, h));

    vec3 col = colChromo * chromoBand * 0.62
        + coronaTint * (streamerMask * 0.68 + tongues)
        + vec3(0.85, 0.32, 0.07) * scatterHalo
        + vec3(1.35, 0.75, 0.32) * pulseGlare;

    col *= quadFade * (1.0 + 0.35 * uClickPulse);

    float alpha = clamp((chromoBand * 0.45 + streamerMask * 0.55 + tongues * 0.8 + scatterHalo * 0.65) * quadFade, 0.0, 0.92);
    gl_FragColor = vec4(col, alpha);
}
`

const SUN_PROMINENCE_VERTEX_SHADER = `
uniform float uTime;
uniform float uPhase;
varying vec2 vUv;
varying vec3 vLocalPos;
varying vec3 vViewNormal;
varying vec3 vViewPos;

${SIMPLEX_3D_GLSL}

void main() {
    vUv = uv;
    vLocalPos = position;

    // Organic apex sway while locking footpoints cleanly into the photosphere
    float apexWeight = pow(sin(clamp(uv.x, 0.0, 1.0) * 3.14159265), 1.35);
    float sway = snoise(position * 1.15 + vec3(uTime * 0.24 + uPhase, -uTime * 0.18, uTime * 0.21));
    float sway2 = snoise(position * 2.4 - vec3(uTime * 0.32, uTime * 0.27 + uPhase, 0.0));
    vec3 offset = normal * (apexWeight * (sway * 0.11 + sway2 * 0.045));

    vec3 displaced = position + offset;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
}
`

const SUN_PROMINENCE_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uPhase;
uniform float uFlowSpeed;
uniform float uCycleSpeed;
uniform float uClickPulse;

varying vec2 vUv;
varying vec3 vLocalPos;
varying vec3 vViewNormal;
varying vec3 vViewPos;

${SIMPLEX_3D_GLSL}

void main() {
    float t = uTime;

    // Braided anisotropic plasma filaments stretched along magnetic field lines
    vec3 strandCoord = vec3(vUv.x * 3.4 - t * uFlowSpeed + uPhase, vUv.y * 14.0, t * 0.22 + uPhase);
    float warp = snoise(strandCoord * 0.65);
    float primaryFlow = fbm3(strandCoord + vec3(0.0, warp * 1.45, 0.0));

    // Secondary counter-flowing coronal rain strands
    vec3 rainCoord = vec3(vUv.x * 6.2 + t * uFlowSpeed * 0.65 - uPhase, vUv.y * 19.0 + warp * 1.1, t * 0.31);
    float rainFlow = snoise(rainCoord);

    float filaments = clamp((primaryFlow * 0.65 + rainFlow * 0.35) * 0.5 + 0.55, 0.0, 1.0);
    filaments = pow(filaments, 1.35);

    // Noise-eroded wispy curtain alpha (no hard ribbon borders)
    float transverse = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float edgeErosion = snoise(vec3(vUv.x * 8.0 - t * 0.5, vUv.y * 7.0, uPhase)) * 0.24;
    float curtain = smoothstep(0.14, 0.92, transverse + edgeErosion);

    // Anchor footpoints cleanly into the photosphere with a warm base glow
    float footFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float footGlow = (exp(-vUv.x * 9.0) + exp(-(1.0 - vUv.x) * 9.0)) * 0.45;

    // Smooth view-angle dissolution so whichever crossed ribbon goes edge-on fades out cleanly
    vec3 viewDir = normalize(-vViewPos);
    float facing = abs(dot(normalize(vViewNormal), viewDir));
    float viewFade = smoothstep(0.08, 0.52, facing);

    // Staggered organic lifecycle + click surge
    float lifecycle = 0.58 + 0.42 * sin(t * uCycleSpeed + uPhase * 1.3);
    float intensity = curtain * filaments * (footFade + footGlow * 0.35) * viewFade;
    intensity *= lifecycle * (0.95 + 0.85 * uClickPulse);

    // HDR solar prominence palette: crimson-red outer wisps -> molten gold -> white-hot core threads
    vec3 colOuter = vec3(1.10, 0.14, 0.015);
    vec3 colMid = vec3(1.85, 0.54, 0.06);
    vec3 colCore = vec3(2.45, 1.55, 0.58);

    float coreMask = smoothstep(0.32, 0.88, filaments * curtain);
    vec3 col = mix(colOuter, colMid, smoothstep(0.15, 0.62, filaments));
    col = mix(col, colCore, pow(coreMask, 1.45));

    gl_FragColor = vec4(col * intensity * 1.45, clamp(intensity, 0.0, 0.95));
}
`

const createProminenceRibbonGeometry = (
    curve: THREE.CatmullRomCurve3,
    tubularSegments: number,
    baseHalfWidth: number,
    twistTurns: number
): THREE.BufferGeometry => {
    const points = curve.getSpacedPoints(tubularSegments)
    const frames = curve.computeFrenetFrames(tubularSegments, false)

    const ribbonCount = 2
    const vertsPerStep = 2
    const vertsPerRibbon = (tubularSegments + 1) * vertsPerStep
    const totalVerts = ribbonCount * vertsPerRibbon
    const trisPerRibbon = tubularSegments * 2
    const totalIndices = ribbonCount * trisPerRibbon * 3

    const positions = new Float32Array(totalVerts * 3)
    const normals = new Float32Array(totalVerts * 3)
    const uvs = new Float32Array(totalVerts * 2)
    const indices = new Uint16Array(totalIndices)

    const offsetDir = new THREE.Vector3()
    const ribbonNormal = new THREE.Vector3()

    for (let r = 0; r < ribbonCount; r++) {
        const baseAngle = r * (Math.PI * 0.5)
        const vOffset = r * vertsPerRibbon
        const iOffset = r * trisPerRibbon * 3

        for (let i = 0; i <= tubularSegments; i++) {
            const t = i / tubularSegments
            const pt = points[i]
            const N = frames.normals[i]
            const B = frames.binormals[i]

            const twist = baseAngle + t * twistTurns * Math.PI * 2
            const ct = Math.cos(twist)
            const st = Math.sin(twist)

            offsetDir.set(
                N.x * ct + B.x * st,
                N.y * ct + B.y * st,
                N.z * ct + B.z * st
            ).normalize()

            ribbonNormal.set(
                -N.x * st + B.x * ct,
                -N.y * st + B.y * ct,
                -N.z * st + B.z * ct
            ).normalize()

            const halfW = baseHalfWidth * (0.38 + 0.92 * Math.sin(t * Math.PI))
            const idx0 = vOffset + i * 2
            const idx1 = idx0 + 1

            positions[idx0 * 3] = pt.x - offsetDir.x * halfW
            positions[idx0 * 3 + 1] = pt.y - offsetDir.y * halfW
            positions[idx0 * 3 + 2] = pt.z - offsetDir.z * halfW

            positions[idx1 * 3] = pt.x + offsetDir.x * halfW
            positions[idx1 * 3 + 1] = pt.y + offsetDir.y * halfW
            positions[idx1 * 3 + 2] = pt.z + offsetDir.z * halfW

            normals[idx0 * 3] = ribbonNormal.x
            normals[idx0 * 3 + 1] = ribbonNormal.y
            normals[idx0 * 3 + 2] = ribbonNormal.z

            normals[idx1 * 3] = ribbonNormal.x
            normals[idx1 * 3 + 1] = ribbonNormal.y
            normals[idx1 * 3 + 2] = ribbonNormal.z

            uvs[idx0 * 2] = t
            uvs[idx0 * 2 + 1] = 0

            uvs[idx1 * 2] = t
            uvs[idx1 * 2 + 1] = 1
        }

        for (let i = 0; i < tubularSegments; i++) {
            const a = vOffset + i * 2
            const b = a + 1
            const c = a + 2
            const d = a + 3
            const base = iOffset + i * 6

            indices[base] = a
            indices[base + 1] = b
            indices[base + 2] = c

            indices[base + 3] = b
            indices[base + 4] = d
            indices[base + 5] = c
        }
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    geom.setIndex(new THREE.BufferAttribute(indices, 1))

    return geom
}

interface ProminenceSpec {
    lon: number
    lat: number
    span: number
    tilt: number
    height: number
    skew: number
    width: number
    twist: number
    flowSpeed: number
    cycleSpeed: number
    phase: number
}

const PROMINENCE_SPECS: Array<ProminenceSpec> = [
    { lon: 0.25, lat: 0.18, span: 0.46, tilt: 0.35, height: 1.38, skew: 0.14, width: 0.14, twist: 0.85, flowSpeed: 0.42, cycleSpeed: 0.31, phase: 0.4 },
    { lon: 1.45, lat: -0.28, span: 0.36, tilt: -0.45, height: 1.24, skew: -0.1, width: 0.11, twist: 0.65, flowSpeed: 0.55, cycleSpeed: 0.43, phase: 1.9 },
    { lon: 2.35, lat: 0.42, span: 0.54, tilt: 0.62, height: 1.46, skew: 0.18, width: 0.16, twist: 1.05, flowSpeed: 0.36, cycleSpeed: 0.27, phase: 3.1 },
    { lon: 3.3, lat: -0.12, span: 0.32, tilt: 0.18, height: 1.19, skew: -0.08, width: 0.10, twist: 0.55, flowSpeed: 0.62, cycleSpeed: 0.49, phase: 4.5 },
    { lon: 4.25, lat: 0.26, span: 0.48, tilt: -0.52, height: 1.34, skew: 0.12, width: 0.13, twist: 0.78, flowSpeed: 0.46, cycleSpeed: 0.36, phase: 5.7 },
    { lon: 5.15, lat: -0.44, span: 0.42, tilt: 0.48, height: 1.29, skew: -0.15, width: 0.12, twist: 0.92, flowSpeed: 0.5, cycleSpeed: 0.39, phase: 2.6 },
    { lon: 5.85, lat: 0.08, span: 0.29, tilt: -0.22, height: 1.16, skew: 0.09, width: 0.095, twist: 0.6, flowSpeed: 0.58, cycleSpeed: 0.45, phase: 0.9 }
]

const sphericalPoint = (lon: number, lat: number, r: number): THREE.Vector3 => {
    const clat = Math.cos(lat)
    return new THREE.Vector3(
        Math.cos(lon) * clat * r,
        Math.sin(lat) * r,
        Math.sin(lon) * clat * r
    )
}

export const createSunAssembly = (radius: number): SunAssembly => {
    const group = new THREE.Group()
    const sunBodyGroup = new THREE.Group()
    group.add(sunBodyGroup)

    const disposables: Array<{ dispose: () => void }> = []

    // Layer 1: Photosphere Sphere
    const sunGeom = new THREE.SphereGeometry(radius, 96, 64)
    const sunMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uRadius: { value: radius },
            uClickPulse: { value: 0 }
        },
        vertexShader: SUN_SURFACE_VERTEX_SHADER,
        fragmentShader: SUN_SURFACE_FRAGMENT_SHADER
    })
    const sunMesh = new THREE.Mesh(sunGeom, sunMat)
    sunMesh.renderOrder = 1
    sunBodyGroup.add(sunMesh)
    disposables.push(sunGeom, sunMat)

    // Layer 2: Volumetric 3D-Locked Corona & Chromospheric Spicules Billboard
    const billboardRadius = radius * 3.25
    const coronaGeom = new THREE.PlaneGeometry(2, 2)
    const coronaMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uSunRadius: { value: radius },
            uBillboardRadius: { value: billboardRadius },
            uSunSpin: { value: 0 },
            uClickPulse: { value: 0 }
        },
        vertexShader: SUN_CORONA_VERTEX_SHADER,
        fragmentShader: SUN_CORONA_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide
    })
    const sunCorona = new THREE.Mesh(coronaGeom, coronaMat)
    sunCorona.frustumCulled = false
    sunCorona.renderOrder = 2
    group.add(sunCorona)
    disposables.push(coronaGeom, coronaMat)

    // Layer 3: 7 Asymmetric Multi-Strand Magnetic Prominence Loops (co-rotating with sunBodyGroup)
    const prominenceMats: Array<THREE.ShaderMaterial> = []

    for (const spec of PROMINENCE_SPECS) {
        const halfSpan = spec.span * 0.5
        const dLon = Math.cos(spec.tilt) * halfSpan
        const dLat = Math.sin(spec.tilt) * halfSpan

        const p0 = sphericalPoint(spec.lon - dLon, spec.lat - dLat, radius * 0.94)
        const p1 = sphericalPoint(
            spec.lon - dLon * 0.35 + spec.skew * 0.4,
            spec.lat - dLat * 0.35 + spec.skew * 0.25,
            radius * spec.height
        )
        const p2 = sphericalPoint(
            spec.lon + dLon * 0.35 + spec.skew * 0.65,
            spec.lat + dLat * 0.35 - spec.skew * 0.2,
            radius * (spec.height + 0.04)
        )
        const p3 = sphericalPoint(spec.lon + dLon, spec.lat + dLat, radius * 0.94)

        const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3])
        const ribbonGeom = createProminenceRibbonGeometry(curve, 36, radius * spec.width, spec.twist)

        const promMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uPhase: { value: spec.phase },
                uFlowSpeed: { value: spec.flowSpeed },
                uCycleSpeed: { value: spec.cycleSpeed },
                uClickPulse: { value: 0 }
            },
            vertexShader: SUN_PROMINENCE_VERTEX_SHADER,
            fragmentShader: SUN_PROMINENCE_FRAGMENT_SHADER,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthTest: true,
            depthWrite: false,
            side: THREE.DoubleSide
        })

        const promMesh = new THREE.Mesh(ribbonGeom, promMat)
        promMesh.renderOrder = 3
        sunBodyGroup.add(promMesh)
        prominenceMats.push(promMat)
        disposables.push(ribbonGeom, promMat)
    }

    const update = (dt: number, simTime: number, clickPulse: number): void => {
        sunBodyGroup.rotation.y += dt * 0.03

        sunMat.uniforms.uTime.value = simTime
        sunMat.uniforms.uClickPulse.value = clickPulse

        coronaMat.uniforms.uTime.value = simTime
        coronaMat.uniforms.uSunSpin.value = sunBodyGroup.rotation.y
        coronaMat.uniforms.uClickPulse.value = clickPulse

        for (const mat of prominenceMats) {
            mat.uniforms.uTime.value = simTime
            mat.uniforms.uClickPulse.value = clickPulse
        }
    }

    const dispose = (): void => {
        for (const d of disposables) {
            d.dispose()
        }
    }

    return { group, update, dispose }
}
