const ALLOWED_HOSTS = [
    'itch.io',
    'itch.zone',
    'hwcdn.net',
    'ozymandias.games'
]

export const isAllowedHost = (): boolean => {
    if (process.env.NODE_ENV !== 'production') return true
    if (typeof window === 'undefined') return true

    const { protocol, hostname } = window.location

    if (protocol !== 'https:' && protocol !== 'http:') return false

    const host = hostname.toLowerCase()

    return ALLOWED_HOSTS.some(
        allowed => host === allowed || host.endsWith(`.${allowed}`)
    )
}
