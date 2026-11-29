import type { Alignment, StageId } from '@/lib/game/types'

export interface GameAudio {
    setMuted: (muted: boolean) => void
    isMuted: () => boolean
    playClick: (stage: StageId, relations: number) => void
    playPurchase: (alignment: Alignment) => void
    playAscend: () => void
    playStrike: () => void
    playOverdrive: () => void
    playCrisis: () => void
    dispose: () => void
}

const STAGE_FREQS: Record<StageId, number> = {
    earth: 196,
    moon: 261.63,
    mars: 220,
    sun: 329.63,
    blackhole: 110
}

export const createGameAudio = (): GameAudio => {
    let ctx: AudioContext | null = null
    let muted = false

    const ensureCtx = (): AudioContext | null => {
        if (muted || typeof window === 'undefined') return null

        if (!ctx) {
            const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

            if (!Ctor) return null

            ctx = new Ctor()
        }

        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => undefined)
        }

        return ctx
    }

    const playTone = (
        freq: number,
        duration: number,
        gainPeak: number,
        type: OscillatorType = 'sine',
        delaySec = 0
    ): void => {
        const audio = ensureCtx()

        if (!audio) return

        const now = audio.currentTime + delaySec
        const osc = audio.createOscillator()
        const gain = audio.createGain()

        osc.type = type
        osc.frequency.setValueAtTime(freq, now)

        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

        osc.connect(gain)
        gain.connect(audio.destination)

        osc.start(now)
        osc.stop(now + duration + 0.02)
    }

    return {
        setMuted: (next: boolean) => {
            muted = next
        },
        isMuted: () => muted,
        playClick: (stage, relations) => {
            const base = STAGE_FREQS[stage]
            const harmonic = relations >= 0 ? base * 1.5 : base * 1.1892
            playTone(base, 0.16, 0.045, 'sine')
            playTone(harmonic, 0.12, 0.016, 'triangle', 0.01)
        },
        playPurchase: alignment => {
            if (alignment === 'socialism') {
                playTone(261.63, 0.22, 0.04, 'sine')
                playTone(392.0, 0.28, 0.035, 'sine', 0.06)
            }
            else if (alignment === 'barbarism') {
                playTone(185.0, 0.22, 0.04, 'triangle')
                playTone(261.63, 0.24, 0.03, 'sawtooth', 0.05)
            }
            else {
                playTone(220, 0.2, 0.035, 'sine')
                playTone(329.63, 0.22, 0.025, 'sine', 0.05)
            }
        },
        playAscend: () => {
            playTone(130.81, 1.1, 0.05, 'sine')
            playTone(196.0, 1.1, 0.04, 'sine', 0.12)
            playTone(293.66, 1.2, 0.035, 'triangle', 0.24)
        },
        playStrike: () => {
            playTone(146.83, 0.45, 0.055, 'triangle')
            playTone(220.0, 0.5, 0.045, 'sine', 0.08)
        },
        playOverdrive: () => {
            playTone(110.0, 0.35, 0.05, 'sawtooth')
            playTone(164.81, 0.42, 0.04, 'triangle', 0.06)
            playTone(233.08, 0.32, 0.028, 'sawtooth', 0.12)
        },
        playCrisis: () => {
            playTone(164.81, 0.4, 0.04, 'sine')
            playTone(174.61, 0.45, 0.035, 'sine', 0.12)
        },
        dispose: () => {
            if (ctx) {
                ctx.close().catch(() => undefined)
                ctx = null
            }
        }
    }
}
