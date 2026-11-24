import type { SiteConfig } from '@/types'
import { getOrigin } from '@/lib/window'

export const siteConfig: SiteConfig = {
name: "OZYMANDIAS",
description: "Ozymandias Studio — Solo indie game developer crafting atmospheric and experimental games in the digital desert.",
url: getOrigin(),
ogImage: '/images/ozymandias-little.png',
email: 'contact@ozymandias.games',
city: "Bursa",
coordinates: "40.1885° N, 29.0610° E",
timeZone: 'Europe/Istanbul',
socials: [
{ label: "Steam", href: 'https://store.steampowered.com/curator/45920429' },
{ label: "itch.io", href: 'https://ozymandiasgames.itch.io/' },
{ label: "Instagram", href: 'https://www.instagram.com/ozymandiasgames/' },
{ label: "YouTube", href: 'https://www.youtube.com/@OzymandiasGames' },
{ label: "TikTok", href: 'https://www.tiktok.com/@ozymandiasgame' },
{ label: "Bluesky", href: 'https://bsky.app/profile/ozymandiasgames.bsky.social' },
{ label: "Reddit", href: 'https://www.reddit.com/user/OzymandiasGame/' },
{ label: "GitHub", href: 'https://github.com/FaithArikan' }
]
}

export const NAVIGATION = [
{ label: "Play", href: '/play' },
{ label: "Studio", href: '/studio' },
{ label: "Contact", href: '/contact' }
]

export const HOME_LINE = "A solo studio."

// Shown one at a time while the camera drifts closer
export const HOME_BEATS = [
"Digital monuments to ambition,",
"impermanence, and the quiet",
"decay of time."
]

// One sentence, set in three lines on large screens
export const STUDIO_LINES = [
"One developer. Endless sand.",
"Atmospheric worlds,",
"built in the dark."
]

export const STUDIO_PHOTO = {
src: "/images/ozymandias-little.png",
alt: "Ozymandias Studio: digital monuments in the dark."
}

export const STUDIO_NOTE = "Bursa, Turkey · Empires Decay"

export const CONTACT_PROMPT = "Write to Ozymandias..."

export const CONTACT_EMAIL_PROMPT = "Your email..."

export const CONTACT_RECEIVED = "Received."

export const COLOPHON = "© 2026 Ozymandias Studio · Empires Decay"
