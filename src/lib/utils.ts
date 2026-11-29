import type { ClassValue } from 'clsx'

import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
return twMerge(clsx(inputs))
}

export function assetUrl(path: string): string {
const clean = path.startsWith('/') ? path.slice(1) : path
return process.env.NEXT_PUBLIC_ITCH_BUILD === '1' ? `./${clean}` : `/${clean}`
}