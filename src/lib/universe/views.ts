export type ViewKey =
| 'home'
| 'play'
| 'work'
| 'project'
| 'studio'
| 'contact'
| 'void'

export interface CameraParams {
// Camera radius, in Schwarzschild radii (R)
distance: number
// Degrees above the plane of the disk
inclination: number
// Degrees around the spin axis
azimuth: number
// Degrees of camera roll
roll: number
// Vertical field of view in degrees, for landscape screens
fov: number
// Where the hole sits on screen, as a fraction of half the width and half the height
shiftX: number
shiftY: number
// Light gains
disk: number
ring: number
stars: number
jet: number
exposure: number
// Long soft streaks drawn out of the front of the disk on near edge-on views
streak: number
}

export interface ViewDefinition {
base: CameraParams
// Where the camera drifts to at the bottom of the page, used when the page has no camera anchors
end?: Partial<CameraParams>
// Named camera positions, picked up from sections marked with data-camera
anchors?: Record<string, Partial<CameraParams>>
// Applied last on screens under 768px wide, for viewpoints that depend on the exact framing
compact?: Partial<CameraParams>
}

// Every page looks at the same object from its own place. The camera never turns around the
// hole while a page is read: scrolling only brings it closer, further, or slides the frame.
export const VIEWS: Record<ViewKey, ViewDefinition> = {
    // Home: wide-angle close perspective matching vlwkaos/threejs-blackhole so the Milky Way
    // spans wide and crisp while the black hole fills the lower half below the Kardashev number.
    home: {
        base: {
            distance: 8.4,
            inclination: 5,
            azimuth: 0,
            roll: 0,
            fov: 84,
            shiftX: 0,
            shiftY: -0.26,
            disk: 1,
            ring: 1,
            stars: 1,
            jet: 0.4,
            exposure: 1,
            streak: 0.6
        },
        anchors: {
            hero: {},
            chart: {
                distance: 11.5,
                inclination: 7,
                shiftX: 0.32,
                shiftY: -0.32,
                exposure: 0.9,
                streak: 0.4
            },
            marxist: {
                distance: 14,
                inclination: 9.5,
                shiftX: -0.32,
                shiftY: -0.28,
                exposure: 0.85,
                streak: 0.3
            }
        }
    },
    // Play: focused celestial stage framed on the left so the right command rail stays clear
    play: {
        base: {
            distance: 7.4,
            inclination: 12,
            azimuth: 18,
            roll: 0,
            fov: 62,
            shiftX: -0.22,
            shiftY: 0.02,
            disk: 1,
            ring: 1,
            stars: 1,
            jet: 0.5,
            exposure: 1.05,
            streak: 0.45
        },
        compact: {
            distance: 8.6,
            shiftX: 0,
            shiftY: 0.28,
            fov: 66
        }
    },
    // Work: smaller and quiet in the upper right
    work: {
        base: {
            distance: 18,
            inclination: 14,
            azimuth: 35,
            roll: -3,
            fov: 76,
            shiftX: 0.58,
            shiftY: 0.52,
            disk: 1.05,
            ring: 1.05,
            stars: 0.9,
            jet: 0.55,
            exposure: 1.05,
            streak: 0.25
        },
        end: {
            distance: 16,
            shiftY: 0.56
        },
        compact: {
            shiftY: 0.64
        }
    },
    // Project: from above, the whole disk as a glowing circle with the shadow at its centre
    project: {
        base: {
            distance: 11,
            inclination: 78,
            azimuth: -25,
            roll: 0,
            fov: 76,
            shiftX: 0.34,
            shiftY: -0.1,
            disk: 0.65,
            ring: 0.65,
            stars: 0.55,
            jet: 0,
            exposure: 0.85,
            streak: 0
        },
        end: {
            distance: 13.5,
            shiftX: 0.1,
            shiftY: 0.12
        },
        compact: {
            shiftY: 0.2
        }
    },
    // Studio: face on, the shadow filling the window and the ring wrapped around it
    studio: {
        base: {
            distance: 4,
            inclination: 84,
            azimuth: 200,
            roll: 0,
            fov: 68,
            shiftX: 0,
            shiftY: 0,
            disk: 0.3,
            ring: 1.35,
            stars: 0.45,
            jet: 0,
            exposure: 1,
            streak: 0
        },
        compact: {
            distance: 4
        }
    },
    // Contact: so close that the hole sits above the top edge and only the lower curve shows
    contact: {
        base: {
            distance: 3.6,
            inclination: 62,
            azimuth: 120,
            roll: 0,
            fov: 44,
            shiftX: 0,
            shiftY: 2.76,
            disk: 0.1,
            ring: 1.3,
            stars: 0.55,
            jet: 0,
            exposure: 1,
            streak: 0
        },
        end: {
            shiftY: 2.7
        },
        compact: {
            distance: 3.6,
            shiftY: 1.9
        }
    },
    void: {
        base: {
            distance: 14,
            inclination: 6,
            azimuth: 210,
            roll: 0,
            fov: 76,
            shiftX: 0.3,
            shiftY: 0.1,
            disk: 0.75,
            ring: 0.85,
            stars: 1,
            jet: 0.3,
            exposure: 1,
            streak: 0.4
        }
    }
}

// The menu keeps the azimuth of the page it opened over and moves the hole, small and quiet, to the right
export const MENU_VIEW: Partial<CameraParams> = {
    distance: 14,
    inclination: 9,
    roll: 0,
    fov: 76,
    shiftX: 0.52,
    shiftY: 0.02,
    disk: 0.75,
    ring: 0.85,
    stars: 0.7,
    jet: 0.25,
    exposure: 0.85,
    streak: 0.35
}

export const CAMERA_KEYS: Array<keyof CameraParams> = [
'distance',
'inclination',
'azimuth',
'roll',
'fov',
'shiftX',
'shiftY',
'disk',
'ring',
'stars',
'jet',
'exposure',
'streak'
]

export const viewForPath = (path: string): ViewKey => {
if (process.env.NEXT_PUBLIC_ITCH_BUILD === '1') return 'play'

const clean = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/'

if (clean === '/') return 'home'
if (clean === '/play') return 'play'
if (clean === '/work') return 'work'
if (clean.startsWith('/work/')) return 'project'
if (clean === '/studio') return 'studio'
if (clean === '/contact') return 'contact'

return 'void'
}
