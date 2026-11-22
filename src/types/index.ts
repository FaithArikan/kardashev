import type { ReactNode } from 'react'

export type SocialLink = {
label: string
href: string
}

export type SiteConfig = {
name: string
description: string
url: string
ogImage?: string
email: string
city: string
coordinates: string
timeZone: string
socials: Array<SocialLink>
}

export type LayoutProps = {
children: ReactNode
className?: string
}

export type SeoProps = {
title?: string
description?: string
ogImage?: string
}

export type ProjectSummary = {
id: string
slug: string
title: string
category: string
year: number
client: string | null
role: string | null
duration: string | null
summary: string | null
cover: string | null
coverAlt: string | null
featured: boolean
sortOrder: number
}

export type ProjectImage = {
src: string
alt: string | null
}

export type Project = ProjectSummary & {
// A single caption, shown under the first image of the sequence
caption: string | null
// An object shown beside the title, drawn on black so it sits in the dark
objectImage: string | null
objectImageAlt: string | null
// Shows the drawn glass and chrome ring beside the title when there is no object image
glassRing: boolean
sequence: Array<ProjectImage>
}

export type TeamMember = {
id: string
name: string
role: string
}
