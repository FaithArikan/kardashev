import type { Project, ProjectSummary, TeamMember } from '@/types'

const PROJECTS: Array<Project> = [
{
id: '1',
slug: 'shifting-sands',
title: 'Shifting Sands',
category: 'Psychological Horror',
year: 2026,
client: 'Ozymandias Studio',
role: 'Solo Development',
duration: 'In Development',
summary: 'Something stirs beneath the Shifting Sands. An unannounced first-person psychological horror experience currently forging in silence.',
cover: '/images/horror-capsule.png',
coverAlt: 'Untitled Atmospheric Horror Game key art',
featured: true,
sortOrder: 1,
caption: 'Something stirs beneath the Shifting Sands. Currently forging in silence.',
objectImage: null,
objectImageAlt: null,
glassRing: true,
sequence: [
{ src: '/images/horror-capsule.png', alt: 'Untitled Atmospheric Horror Game key art' }
]
},
{
id: '2',
slug: 'cubuklu',
title: 'ÇUBUKLU',
category: 'Historical Football Sim',
year: 2025,
client: 'cubuklu.ozymandias.games',
role: 'Design & Engineering',
duration: 'Play in Browser',
summary: 'A historical Fenerbahçe squad draft and Süper Lig season simulator spanning 1907 to 2027. Draft legends across a century of football, pair them with iconic managers, and chase the title across a 34-match league marathon.',
cover: '/images/cubuklu-gungor.jpg',
coverAlt: 'Çubuklu historical Fenerbahçe squad draft and Süper Lig simulator',
featured: true,
sortOrder: 2,
caption: 'A century of football from 1907 to 2027, distilled into a 34-match league marathon.',
objectImage: null,
objectImageAlt: null,
glassRing: false,
sequence: [
{ src: '/images/cubuklu-gungor.jpg', alt: 'Çubuklu historical Fenerbahçe squad draft and Süper Lig simulator' }
]
},
{
id: '3',
slug: 'bursa-from-above',
title: 'BURSA FROM ABOVE',
category: 'Interactive Aerial Map',
year: 2025,
client: 'bursa.ozymandias.games',
role: 'AI Cartography & WebGL',
duration: 'Play in Browser',
summary: "The whole city of Bursa, redrawn by AI as one seamless bird's-eye map: 340 km² and some 100,000 buildings you can zoom into street by street. Take the plane and fly over it, or play MahalLe, the daily guess-the-neighbourhood game.",
cover: '/images/bursa-map.jpg',
coverAlt: 'Bursa From Above seamless aerial map',
featured: true,
sortOrder: 3,
caption: "340 km² and some 100,000 buildings redrawn as one seamless bird's-eye map.",
objectImage: null,
objectImageAlt: null,
glassRing: false,
sequence: [
{ src: '/images/bursa-map.jpg', alt: 'Bursa From Above seamless aerial map' }
]
}
]

const TEAM: Array<TeamMember> = [
{
id: '1',
name: 'Fatih Arıkan',
role: 'Founder & Solo Developer'
}
]

const toSummary = ({ caption: _c, objectImage: _o, objectImageAlt: _oa, glassRing: _g, sequence: _s, ...summary }: Project): ProjectSummary => summary

export const getProjects = async (): Promise<Array<ProjectSummary>> =>
PROJECTS.map(toSummary)

export const getProjectSlugs = async (): Promise<Array<string>> =>
PROJECTS.map(project => project.slug)

export const getProjectWithNext = async (slug: string): Promise<{ project: Project, next: ProjectSummary | null } | null> => {
const index = PROJECTS.findIndex(item => item.slug === slug)

if (index === -1) return null

const project = PROJECTS[index]
const next = PROJECTS.length > 1 ? toSummary(PROJECTS[(index + 1) % PROJECTS.length]) : null

return { project, next }
}

export const getTeam = async (): Promise<Array<TeamMember>> => TEAM
