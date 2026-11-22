const MONTHS = [
"January",
"February",
"March",
"April",
"May",
"June",
"July",
"August",
"September",
"October",
"November",
"December"
]

const parts = (iso: string): [number, number, number] | null => {
const [year, month, day] = iso.slice(0, 10).split('-').map(Number)

if (!year || !month || !day || month < 1 || month > 12) return null

return [year, month, day]
}

// Formatted by hand so the server and the browser always agree
export const formatDate = (iso: string): string => {
const value = parts(iso)

if (!value) return iso

return `${value[2]} ${MONTHS[value[1] - 1]} ${value[0]}`
}

export const formatShortDate = (iso: string): string => {
const value = parts(iso)

if (!value) return iso

return `${pad(value[2])}.${pad(value[1])}.${value[0]}`
}

export const pad = (value: number): string => String(value).padStart(2, '0')
