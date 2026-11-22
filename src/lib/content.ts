import type { Project, ProjectSummary, TeamMember } from '@/types'

import { query } from '@/lib/db'

type Row = Record<string, unknown>

const SUMMARY_COLUMNS = 'id, slug, title, category, year, client, role, duration, summary, cover, cover_alt, featured, sort_order'

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value : null)

const number = (value: unknown, fallback = 0): number => {
const parsed = typeof value === 'number' ? value : Number(value)

return Number.isFinite(parsed) ? parsed : fallback
}

const toProjectSummary = (row: Row): ProjectSummary => ({
id: String(row.id),
slug: String(row.slug),
title: String(row.title),
category: text(row.category) ?? '',
year: number(row.year),
client: text(row.client),
role: text(row.role),
duration: text(row.duration),
summary: text(row.summary),
cover: text(row.cover),
coverAlt: text(row.cover_alt),
featured: number(row.featured) === 1,
sortOrder: number(row.sort_order)
})

const toProject = (row: Row): Project => {
const sequence = [
{ src: text(row.image_wide), alt: text(row.image_wide_alt) },
{ src: text(row.image_left), alt: text(row.image_left_alt) },
{ src: text(row.image_right), alt: text(row.image_right_alt) },
{ src: text(row.image_final), alt: text(row.image_final_alt) }
]
.filter((image): image is { src: string, alt: string | null } => image.src !== null)

return {
...toProjectSummary(row),
caption: text(row.caption_wide),
objectImage: text(row.object_image),
objectImageAlt: text(row.object_image_alt),
glassRing: number(row.glass_ring) === 1,
sequence
}
}

const toTeamMember = (row: Row): TeamMember => ({
id: String(row.id),
name: String(row.name),
role: String(row.role)
})

export const getProjects = async (): Promise<Array<ProjectSummary>> => {
const rows = await query(`SELECT ${SUMMARY_COLUMNS} FROM projects ORDER BY sort_order ASC, year DESC, title ASC`)

return rows.map(toProjectSummary)
}

export const getProjectSlugs = async (): Promise<Array<string>> => {
const rows = await query<{ slug: string }>('SELECT slug FROM projects')

return rows.map(row => row.slug)
}

export const getProjectWithNext = async (slug: string): Promise<{ project: Project, next: ProjectSummary | null } | null> => {
const rows = await query('SELECT * FROM projects WHERE slug = ? LIMIT 1', [slug])

if (rows.length === 0) return null

const project = toProject(rows[0])
const all = await getProjects()
const index = all.findIndex(item => item.slug === slug)
const next = all.length > 1 ? all[(index + 1) % all.length] : null

return { project, next }
}

export const getTeam = async (): Promise<Array<TeamMember>> => {
const rows = await query('SELECT id, name, role FROM team_members ORDER BY sort_order ASC, name ASC')

return rows.map(toTeamMember)
}
