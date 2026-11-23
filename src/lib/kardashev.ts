// Carl Sagan's continuous Kardashev scale: K = (log10(P) - 6) / 10
// Reference epoch: 2026-01-01T00:00:00Z with ~21.1 TW (2.11e13 W) global primary power

export const EPOCH_MS = Date.UTC(2026, 0, 1, 0, 0, 0)
export const BASE_POWER_WATTS = 2.11e13
export const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000

export type GrowthPresetId = 'slow' | 'historical' | 'fusion'

export interface GrowthPreset {
  id: GrowthPresetId
  label: string
  rate: number
  note: string
}

export const GROWTH_PRESETS: Array<GrowthPreset> = [
  {
    id: 'slow',
    label: 'Ecological Constraint (1.0% / yr)',
    rate: 0.01,
    note: 'Degrowth and energy-conservation-led transition'
  },
  {
    id: 'historical',
    label: 'Historical Trend (2.2% / yr)',
    rate: 0.022,
    note: '150-year average global primary energy growth rate'
  },
  {
    id: 'fusion',
    label: 'Fusion & Solar Surge (4.0% / yr)',
    rate: 0.04,
    note: 'Accelerated growth via commercial fusion and orbital solar'
  }
]

export function powerToKardashev(watts: number): number {
  return (Math.log10(watts) - 6) / 10
}

export function kardashevToPower(k: number): number {
  return Math.pow(10, 10 * k + 6)
}

export function getLiveKardashev(nowMs: number, annualRate = 0.022): {
  k: number
  watts: number
  terawatts: number
} {
  const yearsSinceEpoch = (nowMs - EPOCH_MS) / MS_PER_YEAR
  const watts = BASE_POWER_WATTS * Math.pow(1 + annualRate, yearsSinceEpoch)
  const k = powerToKardashev(watts)

  return {
    k,
    watts,
    terawatts: watts / 1e12
  }
}

export function estimateYearForKardashev(targetK: number, annualRate = 0.022): number {
  const baseK = powerToKardashev(BASE_POWER_WATTS)
  const deltaK = targetK - baseK
  const yearsPerK = 10 / Math.log10(1 + annualRate)

  return Math.round(2026 + deltaK * yearsPerK)
}

export interface HistoricalPoint {
  year: number
  k: number
  label: string
  detail: string
}

export const HISTORICAL_POINTS: Array<HistoricalPoint> = [
  {
    year: 1900,
    k: 0.58,
    label: 'Type 0.58',
    detail: '1.0 TW · Coal, steam, and the age of imperialist division'
  },
  {
    year: 1950,
    k: 0.65,
    label: 'Type 0.65',
    detail: '3.2 TW · The oil era and dawn of nuclear power'
  },
  {
    year: 1973,
    k: 0.70,
    label: 'Type 0.70',
    detail: '10 TW · Oil shock and the emergence of ecological limits'
  },
  {
    year: 2026,
    k: 0.732,
    label: 'Type 0.73',
    detail: '21.1 TW · Today: Great Filter threshold and climate crisis'
  }
]

export interface KardashevMilestone {
  type: 'Type I' | 'Type II' | 'Type III'
  k: number
  powerLabel: string
  title: string
  summary: string
  socialism: string
  barbarism: string
}

export const MILESTONES: Array<KardashevMilestone> = [
  {
    type: 'Type I',
    k: 1.0,
    powerLabel: '10¹⁶ W · 10,000 TW',
    title: 'Planetary Civilization',
    summary: 'Harnessing energy equivalent to all sunlight reaching Earth; full stewardship of climate, oceans, and planetary systems.',
    socialism: 'Phase-out of fossil fuels, democratic planetary energy planning, and liberation from compulsory labor through automation.',
    barbarism: 'Domed enclave cities for elites surviving climate collapse, monopolized planetary resources, and eco-fascism.'
  },
  {
    type: 'Type II',
    k: 2.0,
    powerLabel: '10²⁶ W',
    title: 'Stellar Civilization',
    summary: 'Capturing the entire radiative output of the host star (the Sun) via a Dyson Swarm or stellar engineering.',
    socialism: 'Common ownership of stellar energy, the definitive end of scarcity economics, and boundless collective freedom.',
    barbarism: 'Weyland-Yutani-style interstellar monopolies, asteroid colonies where even oxygen is metered, and space feudalism.'
  },
  {
    type: 'Type III',
    k: 3.0,
    powerLabel: '10³⁶ W',
    title: 'Galactic Civilization',
    summary: 'Coordinating the energy of hundreds of billions of stars and black holes across the Milky Way.',
    socialism: 'Universal communism: galactic commons organized through solidarity even across light-speed horizons.',
    barbarism: 'An endless order of exploitation where the galaxy is parceled out among corporate dynasties and space empires.'
  }
]

export type ScenarioId = 'socialism' | 'barbarism'

export interface MarxistScenario {
  id: ScenarioId
  badge: string
  title: string
  subtitle: string
  description: string
  pillars: Array<string>
  reference: string
}

export const MARXIST_SCENARIOS: Record<ScenarioId, MarxistScenario> = {
  socialism: {
    id: 'socialism',
    badge: 'Optimistic Path · Socialism',
    title: 'Socialism: Post-Scarcity Commons',
    subtitle: 'Socializing the means of production and energy',
    description:
      'Humanity overcomes the ecological and nuclear crises at Type 0.7 (the Great Filter), socializes the means of production and energy, and transitions into a post-scarcity planetary commons. Automation expands free human time rather than extracting surplus value.',
    pillars: [
      'Energy is treated as a planetary commons, not a commodity.',
      'Full automation eliminates compulsory toil and secures shared abundance.',
      'Ecological crisis is resolved through scientific, democratic planning instead of profit.'
    ],
    reference: 'Rosa Luxemburg · “Socialism or Barbarism” (1915)'
  },
  barbarism: {
    id: 'barbarism',
    badge: 'Pessimistic Path · Barbarism',
    title: 'Cosmic Barbarism / Space Feudalism',
    subtitle: 'Exporting capitalist property relations into space',
    description:
      'If technology and energy capacity rise while capitalist property relations remain intact, the outcome is not liberation—it is dystopian space capitalism where even oxygen is sold for profit and mega-corporations colonize worlds (such as Alien or The Expanse).',
    pillars: [
      'Higher Kardashev output only scales capital accumulation and militarization.',
      'Interplanetary logistics and life-support systems remain private monopolies.',
      'Workers are driven into debt bondage across low-gravity mines and orbital stations.'
    ],
    reference: 'Alien / The Expanse · Dystopian Space Capitalism'
  }
}
