import type { UniverseFrame } from '@/lib/universe/store'

import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js'
import { computeCamera, createBasis } from '@/lib/universe/camera'
import { VERTEX_SHADER, buildFragmentShader } from '@/lib/universe/shader'

export interface BlackHoleRenderer {
    render: (frame: UniverseFrame) => void
    dispose: () => void
}

const createPlaceholderTexture = (): THREE.DataTexture => {
    const texture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat)

    texture.needsUpdate = true

    return texture
}

export const createRenderer = (canvas: HTMLCanvasElement, onFailure: () => void): BlackHoleRenderer | null => {
    let webgl: THREE.WebGLRenderer

    try {
        webgl = new THREE.WebGLRenderer({
            canvas,
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            premultipliedAlpha: false,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance'
        })
    }
    catch {
        return null
    }

    webgl.setClearColor(0x000000, 1)
    webgl.autoClear = false
    webgl.setPixelRatio(1)

    const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
    const maxAnisotropy = Math.min(16, webgl.capabilities.getMaxAnisotropy())
    const minQuality = compact ? 0.5 : 0.72
    const maxQuality = compact ? 0.88 : 1
    const maxPixels = compact ? 950000 : 3800000

    let quality = compact ? 0.75 : 1
    let cssWidth = canvas.clientWidth || window.innerWidth
    let cssHeight = canvas.clientHeight || window.innerHeight
    let currentWidth = 0
    let currentHeight = 0

    const placeholder = createPlaceholderTexture()
    const loadedTextures: Array<THREE.Texture> = []
    let disposed = false

    const uniforms = {
        time: { value: 0 },
        resolution: { value: new THREE.Vector2(1, 1) },
        cam_pos: { value: new THREE.Vector3() },
        cam_right: { value: new THREE.Vector3(1, 0, 0) },
        cam_up: { value: new THREE.Vector3(0, 1, 0) },
        cam_dir: { value: new THREE.Vector3(0, 0, -1) },
        tan_half_fov: { value: 0.36 },
        cam_shift: { value: new THREE.Vector2() },
        cam_vel: { value: new THREE.Vector3() },
        accretion_disk: { value: true },
        use_disk_texture: { value: true },
        lorentz_transform: { value: true },
        doppler_shift: { value: true },
        beaming: { value: true },
        u_disk: { value: 1 },
        u_stars: { value: 1 },
        u_exposure: { value: 1 },
        u_reveal: { value: 0 },
        u_pointer: { value: new THREE.Vector2() },
        u_pointerPull: { value: 0 },
        bg_texture: { value: placeholder as THREE.Texture },
        disk_texture: { value: placeholder as THREE.Texture }
    }

    const loader = new THREE.TextureLoader()

    const loadTexture = (url: string, target: { value: THREE.Texture }, mipmaps: boolean): void => {
        loader.load(url, texture => {
            if (disposed) {
                texture.dispose()

                return
            }

            texture.magFilter = THREE.LinearFilter
            texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
            texture.generateMipmaps = mipmaps
            texture.anisotropy = mipmaps ? maxAnisotropy : 1
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            texture.colorSpace = THREE.NoColorSpace
            texture.needsUpdate = true

            loadedTextures.push(texture)
            target.value = texture
        })
    }

    loadTexture('/textures/blackhole/milkyway.jpg', uniforms.bg_texture, true)
    loadTexture('/textures/blackhole/accretion_disk.png', uniforms.disk_texture, false)

    const scene = new THREE.Scene()
    const camera = new THREE.Camera()

    camera.position.z = 1

    const geometry = new THREE.PlaneGeometry(2, 2)
    const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: buildFragmentShader(compact ? 1.35 : 1, compact ? 180 : 280),
        depthWrite: false,
        depthTest: false
    })
    const mesh = new THREE.Mesh(geometry, material)

    scene.add(mesh)

    const composer = new EffectComposer(webgl)
    const renderPass = new RenderPass(scene, camera)
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(128, 128), 0.42, 0.35, 0.72)
    const copyPass = new ShaderPass(CopyShader)

    copyPass.renderToScreen = true
    composer.setPixelRatio(1)
    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(copyPass)

    const basis = createBasis()

    let lost = false
    let lastNow = 0
    let sampleTime = 0
    let sampleCount = 0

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
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        let scale = dpr * quality
        const pixels = cssWidth * cssHeight * scale * scale

        if (pixels > maxPixels) scale *= Math.sqrt(maxPixels / pixels)

        const width = Math.max(2, Math.round(cssWidth * scale))
        const height = Math.max(2, Math.round(cssHeight * scale))

        if (currentWidth !== width || currentHeight !== height) {
            currentWidth = width
            currentHeight = height
            webgl.setSize(width, height, false)
            composer.setSize(width, height)
            uniforms.resolution.value.set(width, height)
        }
    }

    // Keep the frame rate smooth by trading resolution, never motion
    const adapt = (now: number): void => {
        if (lastNow) {
            const delta = now - lastNow

            if (delta < 250) {
                sampleTime += delta
                sampleCount++
            }
        }

        lastNow = now

        if (sampleCount < 45) return

        const average = sampleTime / sampleCount

        sampleTime = 0
        sampleCount = 0

        if (average > 26 && quality > minQuality) quality = Math.max(minQuality, quality * 0.88)
        else if (average < 17.6 && quality < maxQuality) quality = Math.min(maxQuality, quality * 1.05)
    }

    const render = (frame: UniverseFrame): void => {
        if (lost || disposed) return

        adapt(performance.now())
        sizeCanvas()

        const params = frame.params
        const boost = frame.boost
        const tilt = frame.tilt
        const cameraBasis = computeCamera(params, boost, tilt, currentWidth, currentHeight, basis)

        uniforms.time.value = frame.reducedMotion ? 0 : frame.time
        uniforms.cam_pos.value.set(cameraBasis.px, cameraBasis.py, cameraBasis.pz)
        uniforms.cam_right.value.set(cameraBasis.rx, cameraBasis.ry, cameraBasis.rz)
        uniforms.cam_up.value.set(cameraBasis.ux, cameraBasis.uy, cameraBasis.uz)
        uniforms.cam_dir.value.set(cameraBasis.fx, cameraBasis.fy, cameraBasis.fz)
        uniforms.tan_half_fov.value = cameraBasis.tanHalf
        uniforms.cam_shift.value.set(params.shiftX * cameraBasis.aspect, params.shiftY)
        uniforms.u_disk.value = params.disk * (1 + 0.35 * boost + 0.4 * tilt)
        uniforms.u_stars.value = params.stars
        uniforms.u_exposure.value = params.exposure * (1 + 0.12 * boost + 0.1 * tilt)
        uniforms.u_reveal.value = frame.reveal
        uniforms.u_pointer.value.set(frame.pointerX, frame.pointerY)
        uniforms.u_pointerPull.value = frame.reducedMotion ? 0 : frame.pointerPull

        bloomPass.strength = 0.42 + 0.15 * boost

        composer.render()
    }

    const dispose = (): void => {
        disposed = true
        observer?.disconnect()
        canvas.removeEventListener('webglcontextlost', onLost)
        geometry.dispose()
        material.dispose()
        placeholder.dispose()
        loadedTextures.forEach(texture => texture.dispose())
        bloomPass.dispose()
        composer.dispose()
        webgl.dispose()
    }

    return { render, dispose }
}
