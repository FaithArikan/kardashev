import type {
    CrisisDef,
    EndingDef,
    EndingId,
    NewsDispatchDef,
    StageDef,
    StageId,
    UpgradeDef
} from '@/lib/game/types'

export const STAGE_ORDER: Array<StageId> = ['earth', 'moon', 'mars', 'sun', 'blackhole']

export const STAGES: Record<StageId, StageDef> = {
    earth: {
        id: 'earth',
        order: 0,
        roman: 'I',
        name: 'Earth',
        subtitle: 'Type 0.00 → Type 0.90 · From First Spark to the Great Filter',
        epigraph: 'From the first megawatt to planetary power, every energy leap asks who owns the surplus.',
        clickVerb: 'Harness Earth Energy',
        startK: 0.00,
        targetK: 0.90,
        ascensionCost: 39000,
        nextStage: 'moon',
        nextProjectName: 'Lunar Orbital Launch',
        baseClickSurplus: 1,
        baseClickPower: 3000,
        cameraDistance: 7.4
    },
    moon: {
        id: 'moon',
        order: 1,
        roman: 'II',
        name: 'Moon',
        subtitle: 'Type 0.90 → I · Helium-3 & Mass Drivers',
        epigraph: 'Who owns the regolith and the microwave beam owns the Earth below.',
        clickVerb: 'Beam Lunar Power',
        startK: 0.90,
        targetK: 1.00,
        ascensionCost: 1100000,
        nextStage: 'mars',
        nextProjectName: 'Interplanetary Mars Fleet',
        baseClickSurplus: 40,
        baseClickPower: 7.70e10,
        cameraDistance: 5.8
    },
    mars: {
        id: 'mars',
        order: 2,
        roman: 'III',
        name: 'Mars',
        subtitle: 'Type I · Planetary Commons or Metered Oxygen',
        epigraph: 'Exporting capitalist property into space turns even breath into rent.',
        clickVerb: 'Focus Soletta Array',
        startK: 1.00,
        targetK: 1.40,
        ascensionCost: 42500000,
        nextStage: 'sun',
        nextProjectName: 'Solar Dyson Seeding',
        baseClickSurplus: 1350,
        baseClickPower: 5.50e14,
        cameraDistance: 6.6
    },
    sun: {
        id: 'sun',
        order: 3,
        roman: 'IV',
        name: 'Sun',
        subtitle: 'Type II · The Dyson Swarm',
        epigraph: 'A star enclosed: the end of material scarcity, or a monopoly over daylight.',
        clickVerb: 'Deploy Dyson Mirror',
        startK: 1.40,
        targetK: 2.20,
        ascensionCost: 1937500000,
        nextStage: 'blackhole',
        nextProjectName: 'Galactic Horizon Expedition',
        baseClickSurplus: 61000,
        baseClickPower: 4.84e22,
        cameraDistance: 8.6
    },
    blackhole: {
        id: 'blackhole',
        order: 4,
        roman: 'V',
        name: 'Sagittarius A*',
        subtitle: 'Type III · Event Horizon & Final Synthesis',
        epigraph: 'At the edge of the galactic core, humanity decides what all this power is for.',
        clickVerb: 'Tap Penrose Horizon',
        startK: 2.20,
        targetK: 3.00,
        ascensionCost: 0,
        nextStage: null,
        nextProjectName: null,
        baseClickSurplus: 3200000,
        baseClickPower: 5.50e30,
        cameraDistance: 15.5
    }
}

export const UPGRADES: Array<UpgradeDef> = [
    // Earth: pre-industrial (1 MW -> 31.6 MW · K 0.00 to 0.15)
    {
        id: 'earth-watermills',
        stage: 'earth',
        alignment: 'neutral',
        name: 'Waterwheels & Windmills',
        subtitle: 'Pre-industrial mechanical power',
        flavor: 'Rivers and trade winds turned into grain, timber, and early iron.',
        baseCost: 25,
        costGrowth: 1.22,
        powerPerSec: 9000,
        surplusPerSec: 0.35,
        clickSurplusBonus: 0.15,
        clickPowerBonus: 3000,
        solidarityPerSec: 0.005,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'earth-satellites'
    },
    {
        id: 'earth-enclosure',
        stage: 'earth',
        alignment: 'barbarism',
        name: 'Enclosure of the Commons',
        subtitle: 'Dispossess shared land for private rent',
        flavor: 'Fenced pastures and waged labor concentrate surplus in merchant ledgers.',
        baseCost: 55,
        costGrowth: 1.20,
        powerPerSec: 141000,
        surplusPerSec: 1.23,
        clickSurplusBonus: 0.33,
        clickPowerBonus: 42000,
        solidarityPerSec: 0,
        stabilityPerSec: -0.00033,
        relationsDelta: -5,
        visualGroup: 'earth-arrays'
    },
    {
        id: 'earth-commons-guilds',
        stage: 'earth',
        alignment: 'socialism',
        name: 'Agrarian & Artisan Commons',
        subtitle: 'Federated workshops & shared granaries',
        flavor: 'Cooperative guilds pool tools and water rights without a landlord toll.',
        baseCost: 65,
        costGrowth: 1.20,
        powerPerSec: 111000,
        surplusPerSec: 1.07,
        clickSurplusBonus: 0.29,
        clickPowerBonus: 33000,
        solidarityPerSec: 0.022,
        stabilityPerSec: 0.0044,
        relationsDelta: 5,
        visualGroup: 'earth-arrays'
    },

    // Era 2: Industrial Revolution (K 0.15 -> 0.35 · MW to GW scale)
    {
        id: 'earth-coal-mills',
        stage: 'earth',
        alignment: 'barbarism',
        name: 'Coal & Steam Factories',
        subtitle: 'Fossil-driven industrial accumulation',
        flavor: 'Blackened skies and sixteen-hour shifts multiply output at ecological cost.',
        baseCost: 210,
        costGrowth: 1.20,
        minK: 0.15,
        powerPerSec: 9.36e6,
        surplusPerSec: 4.25,
        clickSurplusBonus: 0.82,
        clickPowerBonus: 2.08e6,
        solidarityPerSec: 0,
        stabilityPerSec: -0.00099,
        relationsDelta: -6,
        visualGroup: 'earth-satellites'
    },
    {
        id: 'earth-hydro-coops',
        stage: 'earth',
        alignment: 'socialism',
        name: 'Municipal Hydro & Trade Unions',
        subtitle: 'Organized labor & public electrification',
        flavor: 'Eight-hour victories wire public turbines directly into working-class districts.',
        baseCost: 255,
        costGrowth: 1.20,
        minK: 0.15,
        powerPerSec: 7.28e6,
        surplusPerSec: 3.6,
        clickSurplusBonus: 0.74,
        clickPowerBonus: 1.66e6,
        solidarityPerSec: 0.036,
        stabilityPerSec: 0.0055,
        relationsDelta: 6,
        visualGroup: 'earth-arrays'
    },

    // Era 3: Electrification & Oil Age (K 0.35 -> 0.68 · 100 GW scale)
    {
        id: 'earth-geothermal',
        stage: 'earth',
        alignment: 'neutral',
        name: 'Geothermal & Hydro Grid',
        subtitle: 'Baseload planetary infrastructure',
        flavor: 'Deep-crust turbines and river basins wired into continental transmission.',
        baseCost: 720,
        costGrowth: 1.20,
        minK: 0.35,
        powerPerSec: 1.66e10,
        surplusPerSec: 8.68,
        clickSurplusBonus: 1.23,
        clickPowerBonus: 4.16e9,
        solidarityPerSec: 0.0083,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'earth-satellites'
    },
    {
        id: 'earth-shale',
        stage: 'earth',
        alignment: 'barbarism',
        name: 'Petro-Capital & Deep-Shale',
        subtitle: 'Cheap extraction · Ecological drain',
        flavor: 'Burn tomorrow’s atmosphere today to outpace quarterly competitors.',
        baseCost: 1080,
        costGrowth: 1.19,
        minK: 0.35,
        powerPerSec: 5.20e10,
        surplusPerSec: 14,
        clickSurplusBonus: 1.8,
        clickPowerBonus: 1.14e10,
        solidarityPerSec: 0,
        stabilityPerSec: -0.0039,
        relationsDelta: -6,
        visualGroup: 'earth-satellites'
    },
    {
        id: 'earth-solar-coop',
        stage: 'earth',
        alignment: 'socialism',
        name: 'Public Solar Cooperatives',
        subtitle: 'Municipal & worker-owned generation',
        flavor: 'Every kilowatt-hour produced belongs to the neighborhoods that maintain it.',
        baseCost: 1280,
        costGrowth: 1.20,
        minK: 0.35,
        powerPerSec: 4.16e10,
        surplusPerSec: 11,
        clickSurplusBonus: 1.56,
        clickPowerBonus: 9.36e9,
        solidarityPerSec: 0.061,
        stabilityPerSec: 0.0099,
        relationsDelta: 6,
        solidarityCost: 15,
        visualGroup: 'earth-arrays'
    },

    // Era 4: 2026 Great Filter & Planetary Grid (K 0.68 -> 0.90 · TW scale)
    {
        id: 'earth-hvdc',
        stage: 'earth',
        alignment: 'neutral',
        name: 'Continental HVDC Spine',
        subtitle: 'Lossless trans-hemispheric balancing',
        flavor: 'Midnight wind powers noon factories without storing a single barrel of oil.',
        baseCost: 1700,
        costGrowth: 1.21,
        minK: 0.68,
        powerPerSec: 2.34e10,
        surplusPerSec: 15,
        clickSurplusBonus: 1.64,
        clickPowerBonus: 5.20e9,
        solidarityPerSec: 0.014,
        stabilityPerSec: 0.0044,
        relationsDelta: 0,
        visualGroup: 'earth-rings'
    },
    {
        id: 'earth-layoffs',
        stage: 'earth',
        alignment: 'barbarism',
        name: 'Algorithmic Layoffs',
        subtitle: 'Automation as surplus-value extraction',
        flavor: 'Productivity surges while displaced workers are priced out of the grid.',
        baseCost: 2550,
        costGrowth: 1.22,
        minK: 0.68,
        powerPerSec: 5.20e10,
        surplusPerSec: 20,
        clickSurplusBonus: 2.29,
        clickPowerBonus: 1.04e10,
        solidarityPerSec: -0.011,
        stabilityPerSec: -0.0044,
        relationsDelta: -8,
        visualGroup: 'earth-arrays'
    },
    {
        id: 'earth-enclaves',
        stage: 'earth',
        alignment: 'barbarism',
        name: 'Private Climate Enclaves',
        subtitle: 'Fortified domes for capital',
        flavor: 'Shields elite grids from biosphere collapse while rationing the exterior.',
        baseCost: 4900,
        costGrowth: 1.24,
        minK: 0.68,
        powerPerSec: 1.09e11,
        surplusPerSec: 31,
        clickSurplusBonus: 3.6,
        clickPowerBonus: 1.87e10,
        solidarityPerSec: 0,
        stabilityPerSec: 0.022,
        relationsDelta: -10,
        visualGroup: 'earth-rings'
    },
    {
        id: 'earth-four-day',
        stage: 'earth',
        alignment: 'socialism',
        name: 'Four-Day Automation Pact',
        subtitle: 'Convert machine efficiency into free time',
        flavor: 'Automation shortens the working day rather than lengthening the breadline.',
        baseCost: 2850,
        costGrowth: 1.21,
        minK: 0.68,
        powerPerSec: 4.42e10,
        surplusPerSec: 17,
        clickSurplusBonus: 2.05,
        clickPowerBonus: 8.84e9,
        solidarityPerSec: 0.088,
        stabilityPerSec: 0.011,
        relationsDelta: 8,
        solidarityCost: 25,
        visualGroup: 'earth-satellites'
    },
    {
        id: 'earth-democratic-grid',
        stage: 'earth',
        alignment: 'socialism',
        name: 'Democratic Planetary Grid',
        subtitle: 'Zero-fossil scientific planning',
        flavor: 'Fossil combustion is retired by global council vote; the biosphere stabilizes.',
        baseCost: 6500,
        costGrowth: 1.24,
        minK: 0.68,
        powerPerSec: 1.14e11,
        surplusPerSec: 30,
        clickSurplusBonus: 3.93,
        clickPowerBonus: 1.87e10,
        solidarityPerSec: 0.15,
        stabilityPerSec: 0.022,
        relationsDelta: 11,
        solidarityCost: 55,
        visualGroup: 'earth-rings'
    },

    // Moon (K 0.90 - 1.00)
    {
        id: 'moon-regolith',
        stage: 'moon',
        alignment: 'neutral',
        name: 'Lunar Regolith Harvester',
        subtitle: 'Automated sintered solar foundries',
        flavor: 'Moon dust melted into vast photovoltaic plains under vacuum skies.',
        baseCost: 22000,
        costGrowth: 1.20,
        powerPerSec: 2.18e11,
        surplusPerSec: 78,
        clickSurplusBonus: 12,
        clickPowerBonus: 5.20e10,
        solidarityPerSec: 0.015,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'moon-relays'
    },
    {
        id: 'moon-he3-concession',
        stage: 'moon',
        alignment: 'barbarism',
        name: 'Private Helium-3 Concessions',
        subtitle: 'Corporate monopoly on lunar fusion fuel',
        flavor: 'Mare Tranquillitatis is parceled into exclusive corporate extraction leases.',
        baseCost: 54000,
        costGrowth: 1.19,
        powerPerSec: 5.98e11,
        surplusPerSec: 225,
        clickSurplusBonus: 33,
        clickPowerBonus: 1.20e11,
        solidarityPerSec: 0,
        stabilityPerSec: -0.0039,
        relationsDelta: -7,
        visualGroup: 'moon-relays'
    },
    {
        id: 'moon-debt-shifts',
        stage: 'moon',
        alignment: 'barbarism',
        name: 'Low-G Debt-Bonded Shifts',
        subtitle: 'Company-store oxygen & transit debt',
        flavor: 'Miners pay off their launch ticket for eighteen hours a day in lunar dust.',
        baseCost: 168000,
        costGrowth: 1.22,
        powerPerSec: 1.46e12,
        surplusPerSec: 590,
        clickSurplusBonus: 81,
        clickPowerBonus: 2.86e11,
        solidarityPerSec: -0.022,
        stabilityPerSec: -0.0044,
        relationsDelta: -9,
        visualGroup: 'moon-rail'
    },
    {
        id: 'moon-toll-sats',
        stage: 'moon',
        alignment: 'barbarism',
        name: 'Orbital Toll Satellites',
        subtitle: 'Rent-seeking on Earth-bound beams',
        flavor: 'Every watt beamed from the Moon pays a private orbital transit tariff.',
        baseCost: 350000,
        costGrowth: 1.24,
        powerPerSec: 2.50e12,
        surplusPerSec: 1200,
        clickSurplusBonus: 170,
        clickPowerBonus: 4.94e11,
        solidarityPerSec: 0,
        stabilityPerSec: 0.019,
        relationsDelta: -10,
        visualGroup: 'moon-beam'
    },
    {
        id: 'moon-commons',
        stage: 'moon',
        alignment: 'socialism',
        name: 'International Lunar Commons',
        subtitle: 'Treaty-protected shared Helium-3',
        flavor: 'No flag, no lease: lunar fusion fuel enters the planetary common treasury.',
        baseCost: 66000,
        costGrowth: 1.20,
        powerPerSec: 4.94e11,
        surplusPerSec: 185,
        clickSurplusBonus: 28,
        clickPowerBonus: 1.04e11,
        solidarityPerSec: 0.14,
        stabilityPerSec: 0.012,
        relationsDelta: 7,
        visualGroup: 'moon-relays'
    },
    {
        id: 'moon-mass-driver',
        stage: 'moon',
        alignment: 'socialism',
        name: 'Open-Source Mass Driver',
        subtitle: 'Electromagnetic launch commons',
        flavor: 'Public electromagnetic rails fling refined ore into orbit without rocket rent.',
        baseCost: 205000,
        costGrowth: 1.21,
        powerPerSec: 1.25e12,
        surplusPerSec: 500,
        clickSurplusBonus: 74,
        clickPowerBonus: 2.60e11,
        solidarityPerSec: 0.23,
        stabilityPerSec: 0.011,
        relationsDelta: 9,
        solidarityCost: 55,
        visualGroup: 'moon-rail'
    },
    {
        id: 'moon-free-beam',
        stage: 'moon',
        alignment: 'socialism',
        name: 'Free Microwave Power Beam',
        subtitle: 'Unmetered clean energy to Earth',
        flavor: 'Rectennas across the global south receive gigawatts at zero tariff.',
        baseCost: 520000,
        costGrowth: 1.23,
        powerPerSec: 2.70e12,
        surplusPerSec: 1100,
        clickSurplusBonus: 165,
        clickPowerBonus: 5.20e11,
        solidarityPerSec: 0.34,
        stabilityPerSec: 0.025,
        relationsDelta: 12,
        solidarityCost: 120,
        visualGroup: 'moon-beam'
    },

    // Mars (K 1.00 - 1.40)
    {
        id: 'mars-aquifers',
        stage: 'mars',
        alignment: 'neutral',
        name: 'Subsurface Aquifer Drills',
        subtitle: 'Hydrogen & oxygen cracking stations',
        flavor: 'Deep Martian permafrost cracked into breathable air and rocket propellant.',
        baseCost: 830000,
        costGrowth: 1.21,
        powerPerSec: 2.34e15,
        surplusPerSec: 3200,
        clickSurplusBonus: 475,
        clickPowerBonus: 3.12e14,
        solidarityPerSec: 0.028,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'mars-domes'
    },
    {
        id: 'mars-metered-o2',
        stage: 'mars',
        alignment: 'barbarism',
        name: 'Metered Oxygen Domes',
        subtitle: 'Breathable air sold by the liter',
        flavor: 'Work quotas determine your lung allowance; air itself becomes a commodity.',
        baseCost: 2150000,
        costGrowth: 1.20,
        powerPerSec: 7.28e15,
        surplusPerSec: 9900,
        clickSurplusBonus: 1450,
        clickPowerBonus: 9.36e14,
        solidarityPerSec: -0.033,
        stabilityPerSec: -0.0039,
        relationsDelta: -9,
        visualGroup: 'mars-domes'
    },
    {
        id: 'mars-frontier-charter',
        stage: 'mars',
        alignment: 'barbarism',
        name: 'Corporate Frontier Charter',
        subtitle: 'Deregulated asteroid & crust strip-mining',
        flavor: 'Outside Earth jurisdiction, company boards write both labor law and physics.',
        baseCost: 7300000,
        costGrowth: 1.22,
        powerPerSec: 1.87e16,
        surplusPerSec: 28000,
        clickSurplusBonus: 3850,
        clickPowerBonus: 2.44e15,
        solidarityPerSec: -0.044,
        stabilityPerSec: -0.0044,
        relationsDelta: -11,
        visualGroup: 'mars-mirrors'
    },
    {
        id: 'mars-orbital-security',
        stage: 'mars',
        alignment: 'barbarism',
        name: 'Private Orbital Security',
        subtitle: 'Strike-breaking kinetic satellites',
        flavor: 'Suppresses dome strikes in Tharsis while guaranteeing uninterrupted freight.',
        baseCost: 15200000,
        costGrowth: 1.24,
        powerPerSec: 3.74e16,
        surplusPerSec: 65000,
        clickSurplusBonus: 8350,
        clickPowerBonus: 4.68e15,
        solidarityPerSec: 0,
        stabilityPerSec: 0.028,
        relationsDelta: -12,
        visualGroup: 'mars-rings'
    },
    {
        id: 'mars-hydroponics',
        stage: 'mars',
        alignment: 'socialism',
        name: 'Red Mars Hydroponic Commons',
        subtitle: 'Unmetered food, water & oxygen',
        flavor: 'Life support stays off the market across every crater settlement.',
        baseCost: 2480000,
        costGrowth: 1.20,
        powerPerSec: 6.24e15,
        surplusPerSec: 8700,
        clickSurplusBonus: 1250,
        clickPowerBonus: 8.32e14,
        solidarityPerSec: 0.36,
        stabilityPerSec: 0.014,
        relationsDelta: 8,
        visualGroup: 'mars-domes'
    },
    {
        id: 'mars-soletta',
        stage: 'mars',
        alignment: 'socialism',
        name: 'Shared Soletta Mirrors',
        subtitle: 'Cooperative planetary terraforming',
        flavor: 'Orbital foil mirrors warm the southern ice caps under democratic stewardship.',
        baseCost: 8300000,
        costGrowth: 1.22,
        powerPerSec: 1.72e16,
        surplusPerSec: 25500,
        clickSurplusBonus: 3550,
        clickPowerBonus: 2.18e15,
        solidarityPerSec: 0.58,
        stabilityPerSec: 0.018,
        relationsDelta: 10,
        solidarityCost: 140,
        visualGroup: 'mars-mirrors'
    },
    {
        id: 'mars-councils',
        stage: 'mars',
        alignment: 'socialism',
        name: 'Federated Martian Councils',
        subtitle: 'Overcomes the Great Filter permanently',
        flavor: 'Planetary solidarity closes the nuclear and ecological abyss behind us.',
        baseCost: 24000000,
        costGrowth: 1.24,
        powerPerSec: 4.06e16,
        surplusPerSec: 60500,
        clickSurplusBonus: 8050,
        clickPowerBonus: 4.94e15,
        solidarityPerSec: 0.88,
        stabilityPerSec: 0.036,
        relationsDelta: 13,
        solidarityCost: 280,
        clearsFilterAtRelations: 20,
        visualGroup: 'mars-rings'
    },

    // Sun & Dyson Swarm (K 1.40 - 2.20)
    {
        id: 'sun-collectors',
        stage: 'sun',
        alignment: 'neutral',
        name: 'Solar Collector Array',
        subtitle: 'First inner-orbit statite mirrors',
        flavor: 'Ultra-thin mirrors hover on sunlight itself, drinking directly from the photosphere.',
        baseCost: 42000000,
        costGrowth: 1.21,
        powerPerSec: 2.18e23,
        surplusPerSec: 150000,
        clickSurplusBonus: 22000,
        clickPowerBonus: 3.02e22,
        solidarityPerSec: 0.055,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'sun-swarm'
    },
    {
        id: 'sun-mercury-strip',
        stage: 'sun',
        alignment: 'barbarism',
        name: 'Mercury Strip-Mining Syndicate',
        subtitle: 'Dismantling a planet for quarterly yield',
        flavor: 'An entire world fed into mass drivers to build private Dyson shells.',
        baseCost: 122000000,
        costGrowth: 1.20,
        powerPerSec: 7.02e23,
        surplusPerSec: 475000,
        clickSurplusBonus: 71500,
        clickPowerBonus: 9.62e22,
        solidarityPerSec: 0,
        stabilityPerSec: 0,
        relationsDelta: -10,
        visualGroup: 'sun-swarm'
    },
    {
        id: 'sun-stellar-tolls',
        stage: 'sun',
        alignment: 'barbarism',
        name: 'Stellar Toll Monopolies',
        subtitle: 'Enclosure of the Sun’s radiative output',
        flavor: 'Sunlight itself is licensed; habitats pay royalties on every photon.',
        baseCost: 430000000,
        costGrowth: 1.22,
        powerPerSec: 1.82e24,
        surplusPerSec: 1350000,
        clickSurplusBonus: 200000,
        clickPowerBonus: 2.60e23,
        solidarityPerSec: -0.077,
        stabilityPerSec: 0,
        relationsDelta: -12,
        visualGroup: 'sun-rings'
    },
    {
        id: 'sun-weyland',
        stage: 'sun',
        alignment: 'barbarism',
        name: 'Interstellar Franchise Charters',
        subtitle: 'Space feudalism exported beyond Sol',
        flavor: 'Dynastic conglomerates dispatch debt-bound colony arks to neighboring stars.',
        baseCost: 1300000000,
        costGrowth: 1.24,
        powerPerSec: 3.64e24,
        surplusPerSec: 3200000,
        clickSurplusBonus: 425000,
        clickPowerBonus: 5.20e23,
        solidarityPerSec: 0,
        stabilityPerSec: 0,
        relationsDelta: -14,
        visualGroup: 'sun-swarm'
    },
    {
        id: 'sun-dyson-commons',
        stage: 'sun',
        alignment: 'socialism',
        name: 'Open Dyson Swarm Commons',
        subtitle: 'Collective ownership of stellar energy',
        flavor: 'Solar output is pooled across the system; artificial scarcity stops making sense.',
        baseCost: 136000000,
        costGrowth: 1.20,
        powerPerSec: 5.98e23,
        surplusPerSec: 410000,
        clickSurplusBonus: 60500,
        clickPowerBonus: 8.84e22,
        solidarityPerSec: 0.83,
        stabilityPerSec: 0,
        relationsDelta: 9,
        visualGroup: 'sun-swarm'
    },
    {
        id: 'sun-fabricators',
        stage: 'sun',
        alignment: 'socialism',
        name: 'Post-Scarcity Fabricators',
        subtitle: 'Matter synthesis from stellar surplus',
        flavor: 'Any tool, habitat, or instrument can be printed from solar plasma and dust.',
        baseCost: 465000000,
        costGrowth: 1.22,
        powerPerSec: 1.66e24,
        surplusPerSec: 1250000,
        clickSurplusBonus: 180000,
        clickPowerBonus: 2.29e23,
        solidarityPerSec: 1.3,
        stabilityPerSec: 0,
        relationsDelta: 11,
        solidarityCost: 300,
        visualGroup: 'sun-rings'
    },
    {
        id: 'sun-free-time',
        stage: 'sun',
        alignment: 'socialism',
        name: 'Boundless Free Time Protocol',
        subtitle: 'From the realm of necessity to freedom',
        flavor: 'Compulsory labor ends across the Solar System; science and art become universal.',
        baseCost: 1380000000,
        costGrowth: 1.24,
        powerPerSec: 3.48e24,
        surplusPerSec: 2900000,
        clickSurplusBonus: 395000,
        clickPowerBonus: 4.78e23,
        solidarityPerSec: 1.9,
        stabilityPerSec: 0,
        relationsDelta: 14,
        solidarityCost: 550,
        visualGroup: 'sun-swarm'
    },

    // Sagittarius A* (K 2.20 - 3.00)
    {
        id: 'bh-siphon',
        stage: 'blackhole',
        alignment: 'neutral',
        name: 'Accretion Horizon Siphon',
        subtitle: 'Relativistic plasma harvesting',
        flavor: 'Magnetic funnels skim incandescent energy from the ergosphere’s edge.',
        baseCost: 2250000000,
        costGrowth: 1.21,
        powerPerSec: 4.91e30,
        surplusPerSec: 7750000,
        clickSurplusBonus: 1100000,
        clickPowerBonus: 7.28e29,
        solidarityPerSec: 0.11,
        stabilityPerSec: 0,
        relationsDelta: 0,
        visualGroup: 'bh-pylons'
    },
    {
        id: 'bh-penrose-cartel',
        stage: 'blackhole',
        alignment: 'barbarism',
        name: 'Penrose Extraction Cartel',
        subtitle: 'Privatizing rotational spacetime energy',
        flavor: 'Spin-energy of the galactic core is leveraged as collateral for interstellar debt.',
        baseCost: 7000000000,
        costGrowth: 1.20,
        powerPerSec: 1.59e31,
        surplusPerSec: 24000000,
        clickSurplusBonus: 3550000,
        clickPowerBonus: 2.22e30,
        solidarityPerSec: 0,
        stabilityPerSec: 0,
        relationsDelta: -11,
        visualGroup: 'bh-pylons'
    },
    {
        id: 'bh-debt-engine',
        stage: 'blackhole',
        alignment: 'barbarism',
        name: 'Singularity Debt Engine',
        subtitle: 'Time-dilated compound interest',
        flavor: 'Contracts written near the event horizon compound faster than proper time outside.',
        baseCost: 24800000000,
        costGrowth: 1.22,
        powerPerSec: 4.12e31,
        surplusPerSec: 69000000,
        clickSurplusBonus: 9900000,
        clickPowerBonus: 6.03e30,
        solidarityPerSec: -0.14,
        stabilityPerSec: 0,
        relationsDelta: -14,
        visualGroup: 'bh-rings'
    },
    {
        id: 'bh-dynasties',
        stage: 'blackhole',
        alignment: 'barbarism',
        name: 'Galactic Corporate Dynasties',
        subtitle: 'Class rule across a hundred billion stars',
        flavor: 'The Milky Way is parcelled into hereditary balance sheets.',
        baseCost: 76000000000,
        costGrowth: 1.24,
        powerPerSec: 8.68e31,
        surplusPerSec: 163500000,
        clickSurplusBonus: 22000000,
        clickPowerBonus: 1.27e31,
        solidarityPerSec: 0,
        stabilityPerSec: 0,
        relationsDelta: -16,
        visualGroup: 'bh-rings'
    },
    {
        id: 'bh-penrose-commons',
        stage: 'blackhole',
        alignment: 'socialism',
        name: 'Penrose Commons Array',
        subtitle: 'Galactic core shared by all star systems',
        flavor: 'Angular momentum of Sagittarius A* fuels a federation of free worlds.',
        baseCost: 8000000000,
        costGrowth: 1.20,
        powerPerSec: 1.42e31,
        surplusPerSec: 21500000,
        clickSurplusBonus: 3100000,
        clickPowerBonus: 1.98e30,
        solidarityPerSec: 1.7,
        stabilityPerSec: 0,
        relationsDelta: 10,
        visualGroup: 'bh-pylons'
    },
    {
        id: 'bh-solidarity-relays',
        stage: 'blackhole',
        alignment: 'socialism',
        name: 'Relativistic Solidarity Relays',
        subtitle: 'Coordination across light-speed horizons',
        flavor: 'Autonomous regional councils synchronize scientific planning across spiral arms.',
        baseCost: 26800000000,
        costGrowth: 1.22,
        powerPerSec: 3.81e31,
        surplusPerSec: 62500000,
        clickSurplusBonus: 9000000,
        clickPowerBonus: 5.41e30,
        solidarityPerSec: 2.8,
        stabilityPerSec: 0,
        relationsDelta: 13,
        solidarityCost: 550,
        visualGroup: 'bh-rings'
    },
    {
        id: 'bh-universal-commons',
        stage: 'blackhole',
        alignment: 'socialism',
        name: 'Universal Commons Synthesis',
        subtitle: 'Type III collective emancipation',
        flavor: 'From each star according to its fusion; to each world according to its needs.',
        baseCost: 82000000000,
        costGrowth: 1.24,
        powerPerSec: 8.32e31,
        surplusPerSec: 150500000,
        clickSurplusBonus: 20500000,
        clickPowerBonus: 1.19e31,
        solidarityPerSec: 4.1,
        stabilityPerSec: 0,
        relationsDelta: 16,
        solidarityCost: 1050,
        visualGroup: 'bh-rings'
    }
]

export const CRISES: Array<CrisisDef> = [
    {
        id: 'crisis-enclosure-act',
        triggerK: 0.28,
        stage: 'earth',
        title: 'The Steam & Enclosure Divide',
        yearLabel: '1760 · K 0.28',
        prompt: 'Coal engines multiply human muscle tenfold. Will rural commons be enclosed to force labor into mills, or federated into public workshops?',
        choices: [
            {
                id: 'enclose-commons',
                label: 'Enforce Enclosure & Mill Discipline',
                alignment: 'barbarism',
                summary: '+60 Surplus, -1% Biosphere, -8 Relations',
                relationsDelta: -8,
                stabilityDelta: -1,
                solidarityDelta: 0,
                surplusBonus: 60,
                powerMultiplierDelta: 0.04,
                dispatchText: '1760 · Enclosed villages empty into soot-stained textile mills.'
            },
            {
                id: 'charter-guilds',
                label: 'Federate Cooperative Workshops',
                alignment: 'socialism',
                summary: '+8 Solidarity, +3% Biosphere, +8 Relations',
                relationsDelta: 8,
                stabilityDelta: 3,
                solidarityDelta: 8,
                surplusBonus: 25,
                powerMultiplierDelta: 0.03,
                dispatchText: '1760 · Artisan cooperatives share steam boilers and shorten the working week.'
            }
        ]
    },
    {
        id: 'crisis-fossil-century',
        triggerK: 0.58,
        stage: 'earth',
        title: 'The 1 TW Carbon Threshold',
        yearLabel: '1900 · K 0.58',
        prompt: 'Continental grids reach one terawatt through coal and oil. Will imperialism partition the globe for fuel, or electrify cities as public utilities?',
        choices: [
            {
                id: 'imperial-concessions',
                label: 'Partition Global Oil Concessions',
                alignment: 'barbarism',
                summary: '+220 Surplus, -2% Biosphere, -9 Relations',
                relationsDelta: -9,
                stabilityDelta: -2,
                solidarityDelta: 0,
                surplusBonus: 220,
                powerMultiplierDelta: 0.05,
                dispatchText: '1900 · Rival empires carve up coal basins and oilfields under gunboat treaties.'
            },
            {
                id: 'municipal-electrification',
                label: 'Municipalize Public Power Grids',
                alignment: 'socialism',
                summary: '+12 Solidarity, +4% Biosphere, +9 Relations',
                relationsDelta: 9,
                stabilityDelta: 4,
                solidarityDelta: 12,
                surplusBonus: 110,
                powerMultiplierDelta: 0.04,
                dispatchText: '1900 · Publicly owned hydro and tramways bring clean light to every tenement.'
            }
        ]
    },
    {
        id: 'crisis-climate-tipping',
        triggerK: 0.76,
        stage: 'earth',
        title: 'The 2032 Wet-Bulb Threshold',
        yearLabel: '2032 · K 0.76',
        prompt: 'Equatorial grids buckle under lethal heatwaves. Emergency power can be rationed by price or planned as a planetary right.',
        choices: [
            {
                id: 'ration-by-market',
                label: 'Dynamic Surge Pricing',
                alignment: 'barbarism',
                summary: '+Surplus, -6% Biosphere, -10 Relations',
                relationsDelta: -10,
                stabilityDelta: -6,
                solidarityDelta: 0,
                surplusBonus: 240,
                powerMultiplierDelta: 0.04,
                dispatchText: '2032 · Surge tariffs keep data centers cool while peripheral districts go dark.'
            },
            {
                id: 'emergency-commons',
                label: 'Socialize Baseload Cooling',
                alignment: 'socialism',
                summary: '+8% Biosphere, +10 Solidarity, +10 Relations',
                relationsDelta: 10,
                stabilityDelta: 8,
                solidarityDelta: 10,
                surplusBonus: 80,
                powerMultiplierDelta: 0.02,
                dispatchText: '2032 · Emergency public cooling centers save millions; fossil lobbies protest.'
            }
        ]
    },
    {
        id: 'crisis-ai-displacement',
        triggerK: 0.82,
        stage: 'earth',
        title: 'The Great Automation Shock',
        yearLabel: '2041 · K 0.82',
        prompt: 'General robotics now perform 60% of physical and clerical labor. Who captures the liberated hours?',
        choices: [
            {
                id: 'shareholder-dividends',
                label: 'Capture as Capital Dividends',
                alignment: 'barbarism',
                summary: '+12% Output, -7% Stability, -12 Relations',
                relationsDelta: -12,
                stabilityDelta: -7,
                solidarityDelta: -4,
                surplusBonus: 950,
                powerMultiplierDelta: 0.12,
                dispatchText: '2041 · Automated megacorps post record margins amid mass urban precarity.'
            },
            {
                id: 'universal-dividend',
                label: 'Reduce Workweek & Socialize Patents',
                alignment: 'socialism',
                summary: '+20 Solidarity, +6% Stability, +12 Relations',
                relationsDelta: 12,
                stabilityDelta: 6,
                solidarityDelta: 20,
                surplusBonus: 400,
                powerMultiplierDelta: 0.06,
                dispatchText: '2041 · The 20-hour week passes globally; machine surpluses fund public science.'
            }
        ]
    },
    {
        id: 'crisis-grid-privatization',
        triggerK: 0.88,
        stage: 'earth',
        title: 'The Orbital Launch Charter',
        yearLabel: '2054 · K 0.88',
        prompt: 'Humanity stands at the threshold of cislunar industry. Will the Moon be an open scientific commons or a corporate territory?',
        choices: [
            {
                id: 'private-charter',
                label: 'Auction Lunar Quadrants',
                alignment: 'barbarism',
                summary: '+3,200 Surplus, -6% Stability, -14 Relations',
                relationsDelta: -14,
                stabilityDelta: -6,
                solidarityDelta: 0,
                surplusBonus: 3200,
                powerMultiplierDelta: 0.08,
                dispatchText: '2054 · Venture consortia purchase exclusive mineral rights to the Mare Imbrium.'
            },
            {
                id: 'lunar-treaty',
                label: 'Ratify the Lunar Commons Accord',
                alignment: 'socialism',
                summary: '+28 Solidarity, +8% Stability, +14 Relations',
                relationsDelta: 14,
                stabilityDelta: 8,
                solidarityDelta: 28,
                surplusBonus: 1400,
                powerMultiplierDelta: 0.06,
                dispatchText: '2054 · Earth’s labor federations ratify the Lunar Commons Accord.'
            }
        ]
    },
    {
        id: 'crisis-lunar-strike',
        triggerK: 0.94,
        stage: 'moon',
        title: 'The Tycho Crater General Strike',
        yearLabel: '2078 · K 0.94',
        prompt: 'Lunar regolith crews halt mass-driver shipments over radiation shielding and oxygen surcharges.',
        choices: [
            {
                id: 'crush-strike',
                label: 'Throttle Habitat Air Supply',
                alignment: 'barbarism',
                summary: '+35,000 Surplus, -7% Stability, -14 Relations',
                relationsDelta: -14,
                stabilityDelta: -7,
                solidarityDelta: -10,
                surplusBonus: 35000,
                powerMultiplierDelta: 0.1,
                dispatchText: '2078 · Tycho strike broken via atmospheric rationing; resentment hardens.'
            },
            {
                id: 'workers-control',
                label: 'Transfer Mine to Worker Councils',
                alignment: 'socialism',
                summary: '+40 Solidarity, +10% Stability, +14 Relations',
                relationsDelta: 14,
                stabilityDelta: 10,
                solidarityDelta: 40,
                surplusBonus: 15000,
                powerMultiplierDelta: 0.08,
                dispatchText: '2078 · Tycho miners seize the mass drivers and double shielding standards.'
            }
        ]
    },
    {
        id: 'crisis-mars-oxygen',
        triggerK: 1.08,
        stage: 'mars',
        title: 'The Martian Oxygen Metering Crisis',
        yearLabel: '2136 · K 1.08',
        prompt: 'An atmospheric processor fails in Marineris. Corporate domes demand lifetime labor contracts for emergency air.',
        choices: [
            {
                id: 'enforce-contracts',
                label: 'Enforce Debt-for-Oxygen Contracts',
                alignment: 'barbarism',
                summary: '+1.2M Surplus, -12% Stability, -14 Relations',
                relationsDelta: -14,
                stabilityDelta: -12,
                solidarityDelta: -12,
                surplusBonus: 1200000,
                powerMultiplierDelta: 0.12,
                dispatchText: '2136 · Oxygen debt ledgers bind three generations of Marineris workers.'
            },
            {
                id: 'expropriate-atmosphere',
                label: 'Expropriate Atmospheric Plants',
                alignment: 'socialism',
                summary: '+65 Solidarity, +12% Stability, +15 Relations',
                relationsDelta: 15,
                stabilityDelta: 12,
                solidarityDelta: 65,
                surplusBonus: 450000,
                powerMultiplierDelta: 0.1,
                dispatchText: '2136 · Marineris communes dismantle oxygen meters in a single night.'
            }
        ]
    },
    {
        id: 'crisis-red-mars',
        triggerK: 1.24,
        stage: 'mars',
        title: 'The Red Mars Referendum',
        yearLabel: '2195 · K 1.24',
        prompt: 'Terraforming mirrors can either warm the entire planet for shared agriculture or power orbital luxury enclaves.',
        choices: [
            {
                id: 'enclave-priority',
                label: 'Prioritize Sovereign Enclaves',
                alignment: 'barbarism',
                summary: '+15% Output, -15 Relations',
                relationsDelta: -15,
                stabilityDelta: -6,
                solidarityDelta: 0,
                surplusBonus: 2500000,
                powerMultiplierDelta: 0.15,
                dispatchText: '2195 · Sovereign domes rise above dust storms; the commons are left frozen.'
            },
            {
                id: 'red-mars-pact',
                label: 'Inaugurate Planetary Commons',
                alignment: 'socialism',
                summary: '+80 Solidarity, +15% Stability, +16 Relations',
                relationsDelta: 16,
                stabilityDelta: 15,
                solidarityDelta: 80,
                surplusBonus: 1200000,
                powerMultiplierDelta: 0.12,
                dispatchText: '2195 · First liquid rivers flow across Red Mars under democratic stewardship.'
            }
        ]
    },
    {
        id: 'crisis-dyson-enclosure',
        triggerK: 1.55,
        stage: 'sun',
        title: 'The Dyson Enclosure Act',
        yearLabel: '2480 · K 1.55',
        prompt: 'As the swarm thickens around the Sun, private syndicates claim exclusive orbital shells and shadow unpaying habitats.',
        choices: [
            {
                id: 'enclose-sun',
                label: 'Recognize Stellar Property Deeds',
                alignment: 'barbarism',
                summary: '+45M Surplus, -16 Relations',
                relationsDelta: -16,
                stabilityDelta: 0,
                solidarityDelta: -15,
                surplusBonus: 45000000,
                powerMultiplierDelta: 0.16,
                dispatchText: '2480 · Sunlight itself now carries a corporate serial number.'
            },
            {
                id: 'open-star',
                label: 'Declare the Sun a Common Heritage',
                alignment: 'socialism',
                summary: '+120 Solidarity, +16 Relations',
                relationsDelta: 16,
                stabilityDelta: 0,
                solidarityDelta: 120,
                surplusBonus: 22000000,
                powerMultiplierDelta: 0.14,
                dispatchText: '2480 · Dyson statites open-sourced; stellar energy floods every habitat.'
            }
        ]
    },
    {
        id: 'crisis-monopoly-war',
        triggerK: 1.92,
        stage: 'sun',
        title: 'The Kuiper Freight Blockade',
        yearLabel: '2890 · K 1.92',
        prompt: 'Rival corporate fleets threaten relativistic kinetic strikes unless the outer system submits to debt consolidation.',
        choices: [
            {
                id: 'imperial-merger',
                label: 'Consolidate Mega-Syndicate',
                alignment: 'barbarism',
                summary: '+18% Output, -16 Relations',
                relationsDelta: -16,
                stabilityDelta: 0,
                solidarityDelta: 0,
                surplusBonus: 120000000,
                powerMultiplierDelta: 0.18,
                dispatchText: '2890 · One interstellar boardroom absorbs every rival fleet.'
            },
            {
                id: 'federate-outer',
                label: 'Disarm Fleets into Transit Commons',
                alignment: 'socialism',
                summary: '+180 Solidarity, +16 Relations',
                relationsDelta: 16,
                stabilityDelta: 0,
                solidarityDelta: 180,
                surplusBonus: 65000000,
                powerMultiplierDelta: 0.15,
                dispatchText: '2890 · Warships refitted as relativistic science arks bound for the galactic core.'
            }
        ]
    },
    {
        id: 'crisis-horizon-accord',
        triggerK: 2.38,
        stage: 'blackhole',
        title: 'The Ergosphere Question',
        yearLabel: 'Epoch 12,400 · K 2.38',
        prompt: 'Orbiting Sagittarius A*, relativistic time dilation separates core administrators from outer-arm workers by centuries.',
        choices: [
            {
                id: 'temporal-rent',
                label: 'Exploit Time-Dilation Arbitrage',
                alignment: 'barbarism',
                summary: '+1.5B Surplus, -16 Relations',
                relationsDelta: -16,
                stabilityDelta: 0,
                solidarityDelta: 0,
                surplusBonus: 1500000000,
                powerMultiplierDelta: 0.16,
                dispatchText: 'Epoch 12,400 · Outer spiral arms owe eternal interest to timeless core vaults.'
            },
            {
                id: 'asynchronous-federation',
                label: 'Establish Asynchronous Commons',
                alignment: 'socialism',
                summary: '+260 Solidarity, +16 Relations',
                relationsDelta: 16,
                stabilityDelta: 0,
                solidarityDelta: 260,
                surplusBonus: 700000000,
                powerMultiplierDelta: 0.15,
                dispatchText: 'Epoch 12,400 · Every arm governs itself; the core beams pure unconditioned power.'
            }
        ]
    },
    {
        id: 'crisis-final-surplus',
        triggerK: 2.75,
        stage: 'blackhole',
        title: 'The Final Surplus',
        yearLabel: 'Epoch 48,000 · K 2.75',
        prompt: 'Galactic power approaches 10³⁶ Watts. One last choice defines why a civilization masters a galaxy.',
        choices: [
            {
                id: 'infinite-accumulation',
                label: 'Feed the Singularity of Capital',
                alignment: 'barbarism',
                summary: '+20% Output, -18 Relations',
                relationsDelta: -18,
                stabilityDelta: 0,
                solidarityDelta: 0,
                surplusBonus: 3200000000,
                powerMultiplierDelta: 0.2,
                dispatchText: 'Epoch 48,000 · Every photon in the Milky Way is collateralized.'
            },
            {
                id: 'realm-of-freedom',
                label: 'Cross into the Realm of Freedom',
                alignment: 'socialism',
                summary: '+340 Solidarity, +18 Relations',
                relationsDelta: 18,
                stabilityDelta: 0,
                solidarityDelta: 340,
                surplusBonus: 1800000000,
                powerMultiplierDelta: 0.18,
                dispatchText: 'Epoch 48,000 · Compulsory labor ends; the galaxy runs as a shared commons.'
            }
        ]
    }
]

export const ENDINGS: Record<EndingId, EndingDef> = {
    'universal-commons': {
        id: 'universal-commons',
        badge: 'Type III · Universal Commons',
        title: 'Socialism Across the Stars',
        subtitle: 'K ≥ 3.00 · Collective Ownership of Galactic Energy',
        epitaph:
            'Humanity cleared the Great Filter without burning the biosphere, brought production under public ownership from Earth’s grids to Sagittarius A*, and turned cosmic wattage into free time.',
        quote: '“The realm of freedom actually begins only where labor which is determined by necessity ceases.”'
    },
    'singularity-of-capital': {
        id: 'singularity-of-capital',
        badge: 'Type III · Cosmic Barbarism',
        title: 'The Singularity of Capital',
        subtitle: 'K ≥ 3.00 · Galactic Space Feudalism',
        epitaph:
            'We tapped 10³⁶ Watts and reached a hundred billion stars, yet property relations never budged. Oxygen is metered on distant worlds, debt compounds across light-years, and the black hole feeds endless accumulation.',
        quote: '“Accumulation for accumulation’s sake, production for production’s sake.”'
    },
    'unfinished-dialectic': {
        id: 'unfinished-dialectic',
        badge: 'Type III · Unresolved Dialectic',
        title: 'Contradiction Among the Stars',
        subtitle: 'K ≥ 3.00 · Neither Commons Nor Monopoly',
        epitaph:
            'Galactic power was built through fragile truces between public commons and private cartels. The class struggle was never settled; it just scaled up to the size of the Milky Way.',
        quote: '“History does not end at Type III; the contradiction only changes its altitude.”'
    },
    'great-filter-collapse': {
        id: 'great-filter-collapse',
        badge: 'Great Filter · Ecological Collapse',
        title: 'Barbarism Realized',
        subtitle: 'Biosphere Stability Reached 0%',
        epitaph:
            'Short-term extraction outpaced the planet’s limits. Before humanity could build a stable commons, the biosphere gave way under ecological and social breakdown.',
        quote: '“Bourgeois society stands at the crossroads, either transition to socialism or regression into barbarism.” - Rosa Luxemburg'
    }
}

export const NEWS_DISPATCHES: Array<NewsDispatchDef> = [
    // Earth — Pre-industrial (K 0.00 to 0.15)
    {
        id: 'news-earth-hearth',
        stage: 'earth',
        triggerK: 0.015,
        tone: 'neutral',
        text: '1510 · Charcoal hearths and overshot wheels multiply human muscle tenfold along river valleys.'
    },
    {
        id: 'news-earth-mill-toll',
        stage: 'earth',
        triggerK: 0.045,
        maxK: 0.16,
        maxRelations: -5,
        tone: 'barbarism',
        text: '1530 · Feudal mill monopolies outlaw hand-querns; every sack of flour now pays a lordly toll.'
    },
    {
        id: 'news-earth-guild-charter',
        stage: 'earth',
        triggerK: 0.045,
        maxK: 0.16,
        minRelations: 5,
        tone: 'socialism',
        text: '1530 · Valley weavers and millwrights draft a shared water-rights charter; river power stays common.'
    },
    {
        id: 'news-earth-printing',
        stage: 'earth',
        triggerK: 0.095,
        tone: 'neutral',
        text: '1560 · Movable type and hydraulic paper mills spread workshop manuals faster than censors can burn them.'
    },
    {
        id: 'news-earth-enclosure-riots',
        stage: 'earth',
        triggerK: 0.135,
        tone: 'warning',
        text: '1590 · Hedgerows torn down at midnight as displaced cottagers march against fenced commons.'
    },

    // Earth — Industrial Revolution (K 0.15 to 0.35)
    {
        id: 'news-earth-steam-pump',
        stage: 'earth',
        triggerK: 0.17,
        tone: 'neutral',
        text: '1610 · Atmospheric steam pumps drain flooded coal seams; subterranean sunlight begins to burn.'
    },
    {
        id: 'news-earth-factory-bell',
        stage: 'earth',
        triggerK: 0.20,
        maxK: 0.35,
        maxRelations: -5,
        tone: 'barbarism',
        text: '1630 · Factory bells replace sunrise; twelve-hour shifts discipline weavers to the rhythm of the flywheel.'
    },
    {
        id: 'news-earth-mutual-aid',
        stage: 'earth',
        triggerK: 0.20,
        maxK: 0.35,
        minRelations: 5,
        tone: 'socialism',
        text: '1630 · Machinist cooperatives pool strike funds and open evening mechanics’ institutes across mill towns.'
    },
    {
        id: 'news-earth-rail-grid',
        stage: 'earth',
        triggerK: 0.24,
        tone: 'neutral',
        text: '1655 · Iron rail corridors stitch coalfields to ports; distance shrinks to a timetable.'
    },
    {
        id: 'news-earth-telegraph',
        stage: 'earth',
        triggerK: 0.28,
        tone: 'neutral',
        text: '1680 · Undersea copper cables carry commodity prices—and strike bulletins—across oceans in seconds.'
    },
    {
        id: 'news-earth-smog-winter',
        stage: 'earth',
        triggerK: 0.32,
        tone: 'warning',
        text: '1710 · Soot darkens alpine snowpacks; astronomers note the first measurable haze above industrial basins.'
    },

    // Earth — Electric, Atomic & Information Age (K 0.35 to 0.90)
    {
        id: 'news-earth-ac-grid',
        stage: 'earth',
        triggerK: 0.42,
        tone: 'neutral',
        text: '1775 · High-voltage alternating grids light midnight tramways; energy becomes a continental utility.'
    },
    {
        id: 'news-earth-hydro-commons',
        stage: 'earth',
        triggerK: 0.52,
        maxK: 0.78,
        minRelations: 10,
        tone: 'socialism',
        text: '1855 · Municipal power boards wire rural provinces at cost; electrification ceases to wait on profit margins.'
    },
    {
        id: 'news-earth-oil-cartel',
        stage: 'earth',
        triggerK: 0.52,
        maxK: 0.78,
        maxRelations: -10,
        tone: 'barbarism',
        text: '1855 · Seven petroleum trusts partition refining corridors and quietly shelve electric transit patents.'
    },
    {
        id: 'news-earth-atomic-spark',
        stage: 'earth',
        triggerK: 0.62,
        tone: 'neutral',
        text: '1935 · Controlled fission sustains its first steady chain reaction; matter itself enters the power ledger.'
    },
    {
        id: 'news-earth-satellite-ring',
        stage: 'earth',
        triggerK: 0.70,
        tone: 'neutral',
        text: '2000 · Orbital telemetry tracks every glacier and cargo vessel in real time; the planet sees itself whole.'
    },
    {
        id: 'news-earth-biosphere-alert',
        stage: 'earth',
        triggerK: 0.74,
        maxStability: 75,
        tone: 'warning',
        text: '2028 · Ocean heat records shatter for the fifth consecutive year; climate scientists issue a Red Filter bulletin.'
    },
    {
        id: 'news-earth-orbital-tether',
        stage: 'earth',
        triggerK: 0.83,
        tone: 'neutral',
        text: '2052 · High-altitude launch loops clear orbital trials; Earth’s gravity well is no longer a closed ceiling.'
    },

    // Moon — Helium-3 & Mass Drivers (K 0.90 to 1.00)
    {
        id: 'news-moon-shackleton',
        stage: 'moon',
        triggerK: 0.905,
        tone: 'neutral',
        text: '2071 · Shackleton Rim solar towers lock onto eternal sunlight; the first permanent lunar grid comes online.'
    },
    {
        id: 'news-moon-regolith-smelter',
        stage: 'moon',
        triggerK: 0.92,
        tone: 'neutral',
        text: '2075 · Automated sinter kilns bake lunar basalt into radiation vaults and parabolic dishes.'
    },
    {
        id: 'news-moon-company-scrip',
        stage: 'moon',
        triggerK: 0.935,
        maxK: 1.00,
        maxRelations: -10,
        tone: 'barbarism',
        text: '2079 · Mare Tranquillitatis contractors replace wages with habitat scrip redeemable only at corporate commissaries.'
    },
    {
        id: 'news-moon-air-charter',
        stage: 'moon',
        triggerK: 0.935,
        maxK: 1.00,
        minRelations: 10,
        tone: 'socialism',
        text: '2079 · Lunar technical unions ratify the Breath Charter: life-support and radiation shielding are permanently non-billable.'
    },
    {
        id: 'news-moon-mass-driver',
        stage: 'moon',
        triggerK: 0.955,
        tone: 'neutral',
        text: '2084 · Electromagnetic railgun on Oceanus Procellarum hurls its first thousand-ton ingot to L5.'
    },
    {
        id: 'news-moon-rectenna-beam',
        stage: 'moon',
        triggerK: 0.97,
        tone: 'neutral',
        text: '2088 · Microwave rectennas in Earth’s deserts draw gigawatts straight from the lunar terminator.'
    },
    {
        id: 'news-moon-dust-strike',
        stage: 'moon',
        triggerK: 0.982,
        tone: 'warning',
        text: '2091 · Fine regolith abrasion jams three He-3 harvesters; crews demand double maintenance intervals.'
    },
    {
        id: 'news-moon-type-one-eve',
        stage: 'moon',
        triggerK: 0.992,
        tone: 'neutral',
        text: '2094 · Combined Earth–Luna output brushes 10¹⁶ Watts; humanity stands on the threshold of Type I.'
    },

    // Mars — Planetary Commons or Metered Oxygen (K 1.00 to 1.40)
    {
        id: 'news-mars-landing',
        stage: 'mars',
        triggerK: 1.02,
        tone: 'neutral',
        text: '2109 · Ice miners in Arcadia Planitia crack their first subterranean aquifer; meltwater fills the dome reservoirs.'
    },
    {
        id: 'news-mars-phobos-dock',
        stage: 'mars',
        triggerK: 1.06,
        tone: 'neutral',
        text: '2135 · Phobos drydocks assemble bulk freighters in microgravity, cutting interplanetary transit costs by half.'
    },
    {
        id: 'news-mars-dust-storm',
        stage: 'mars',
        triggerK: 1.11,
        tone: 'warning',
        text: '2168 · Planet-wide dust storm dims surface arrays for forty sols; nuclear baseload holds the line.'
    },
    {
        id: 'news-mars-commons-seed',
        stage: 'mars',
        triggerK: 1.15,
        maxK: 1.40,
        minRelations: 10,
        tone: 'socialism',
        text: '2194 · Federated agronomists open-source frost-hardy lichen strains across every canyon commune.'
    },
    {
        id: 'news-mars-oxygen-futures',
        stage: 'mars',
        triggerK: 1.15,
        maxK: 1.40,
        maxRelations: -10,
        tone: 'barbarism',
        text: '2194 · Tharsis exchanges list quarterly oxygen futures; dome rents spike ahead of perihelion dust season.'
    },
    {
        id: 'news-mars-soletta-dawn',
        stage: 'mars',
        triggerK: 1.20,
        tone: 'neutral',
        text: '2226 · Orbital soletta mirrors focus twin suns onto the southern ice cap; barometric pressure ticks upward.'
    },
    {
        id: 'news-mars-rail-canyon',
        stage: 'mars',
        triggerK: 1.27,
        tone: 'neutral',
        text: '2272 · Pressurized maglev tubes span Valles Marineris, linking forty settlements in three hours.'
    },
    {
        id: 'news-mars-first-rain',
        stage: 'mars',
        triggerK: 1.33,
        tone: 'neutral',
        text: '2311 · Telemetry from Hellas Basin records the first liquid rainfall on Mars in three billion years.'
    },
    {
        id: 'news-mars-mercury-probe',
        stage: 'mars',
        triggerK: 1.37,
        tone: 'neutral',
        text: '2337 · Self-replicating smelter probes depart Martian shipyards bound for Mercury’s sunward crust.'
    },

    // Sun — The Dyson Swarm (K 1.40 to 2.20)
    {
        id: 'news-sun-mercury-strip',
        stage: 'sun',
        triggerK: 1.44,
        tone: 'neutral',
        text: '2382 · Mercury’s equatorial mass drivers launch a continuous ribbon of silicon mirrors into close solar orbit.'
    },
    {
        id: 'news-sun-first-ring',
        stage: 'sun',
        triggerK: 1.52,
        tone: 'neutral',
        text: '2449 · The first complete Dyson statite ring closes around the Sun; planetary scarcity becomes an accounting choice.'
    },
    {
        id: 'news-sun-solar-toll',
        stage: 'sun',
        triggerK: 1.62,
        maxK: 2.20,
        maxRelations: -10,
        tone: 'barbarism',
        text: '2589 · Inner-shell syndicates auction beam priority windows; outer-belt habitats dim during peak billing cycles.'
    },
    {
        id: 'news-sun-free-photons',
        stage: 'sun',
        triggerK: 1.62,
        maxK: 2.20,
        minRelations: 10,
        tone: 'socialism',
        text: '2589 · Solar Commons relays broadcast unmetered petawatts to every rock from Venus to the Kuiper cliffs.'
    },
    {
        id: 'news-sun-starlifting',
        stage: 'sun',
        triggerK: 1.74,
        tone: 'neutral',
        text: '2757 · Magnetic star-lifting coils siphon hydrogen plasma straight from the photosphere, extending the Sun’s lifespan.'
    },
    {
        id: 'news-sun-matrioshka',
        stage: 'sun',
        triggerK: 1.86,
        tone: 'neutral',
        text: '2925 · Nested thermal shells turn waste infrared into planetary-scale computation; light-delay becomes the new frontier.'
    },
    {
        id: 'news-sun-light-lag',
        stage: 'sun',
        triggerK: 1.98,
        tone: 'warning',
        text: '3093 · Eight-hour round-trip signals strain central planning; outer-system councils demand autonomous relay governance.'
    },
    {
        id: 'news-sun-shkadov',
        stage: 'sun',
        triggerK: 2.06,
        tone: 'neutral',
        text: '3205 · Asymmetric mirror arrays test micro-thrust on the solar corona; the entire system can now steer.'
    },
    {
        id: 'news-sun-core-beacon',
        stage: 'sun',
        triggerK: 2.14,
        tone: 'neutral',
        text: '3317 · Relativistic laser sails accelerate out of the Oort Cloud, charting beacons toward Sagittarius A*.'
    },

    // Sagittarius A* — Event Horizon & Final Synthesis (K 2.20 to 3.00)
    {
        id: 'news-bh-arrival',
        stage: 'blackhole',
        triggerK: 2.24,
        tone: 'neutral',
        text: 'Epoch 5,600 · Lead arks brake into the inner accretion disk of Sagittarius A*; four million solar masses curve the sky.'
    },
    {
        id: 'news-bh-penrose-tap',
        stage: 'blackhole',
        triggerK: 2.34,
        tone: 'neutral',
        text: 'Epoch 11,100 · First Penrose mass-ejectors skim rotational energy from the ergosphere, outshining a billion suns.'
    },
    {
        id: 'news-bh-time-ledger',
        stage: 'blackhole',
        triggerK: 2.46,
        maxK: 3.00,
        maxRelations: -10,
        tone: 'barbarism',
        text: 'Epoch 17,700 · Deep-well clearinghouses exploit gravitational time dilation, compounding century-long interest in a local afternoon.'
    },
    {
        id: 'news-bh-async-council',
        stage: 'blackhole',
        triggerK: 2.46,
        maxK: 3.00,
        minRelations: 10,
        tone: 'socialism',
        text: 'Epoch 17,700 · Spiral-arm federations ratify relativistic reciprocity: no frame of reference may extract surplus from another’s clock.'
    },
    {
        id: 'news-bh-accretion-lattice',
        stage: 'blackhole',
        triggerK: 2.58,
        tone: 'neutral',
        text: 'Epoch 24,300 · Magnetic containment lattices thread the accretion torus, converting infalling plasma into coherent gamma beams.'
    },
    {
        id: 'news-bh-spiral-relays',
        stage: 'blackhole',
        triggerK: 2.70,
        tone: 'neutral',
        text: 'Epoch 30,900 · Core-to-rim power corridors link the Perseus and Orion arms; galactic dark-zones light up on star charts.'
    },
    {
        id: 'news-bh-hawking-vault',
        stage: 'blackhole',
        triggerK: 2.84,
        tone: 'neutral',
        text: 'Epoch 38,600 · Long-memory archives etched into neutron-star crusts preserve every language spoken since Earth’s first watt.'
    },
    {
        id: 'news-bh-type-three-brink',
        stage: 'blackhole',
        triggerK: 2.95,
        tone: 'neutral',
        text: 'Epoch 44,650 · Galactic output nears 10³⁶ Watts. Across a hundred billion stars, the final ledger of history awaits.'
    }
]
