type Row = Record<string, unknown>

interface DatabasePayload {
success?: boolean
rows?: Array<Row>
result?: Array<{ results?: Array<Row> }>
errors?: Array<{ message?: string }>
message?: string
}

// Server only. Talks to the project's SQLite database over HTTP with parameterised SQL.
export const query = async <T = Row>(sql: string, params: Array<unknown> = []): Promise<Array<T>> => {
if (typeof window !== 'undefined') throw new Error('The database can only be queried from server code.')

const url = process.env.DATABASE_URL
const token = process.env.DATABASE_TOKEN

if (!url || !token) throw new Error('The database is not configured.')

const controller = new AbortController()
const timeout = setTimeout(() => controller.abort(), 15000)

try {
const response = await fetch(url, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
Authorization: `Bearer ${token}`
},
body: JSON.stringify({ sql, params }),
signal: controller.signal
})

const payload = (await response.json().catch(() => null)) as DatabasePayload | null

if (!response.ok || !payload || payload.success === false) {
const reason = payload?.errors?.[0]?.message || payload?.message || `status ${response.status}`

throw new Error(`Database query failed: ${reason}`)
}

const fromResult = payload.result?.[0]?.results
const rows = Array.isArray(fromResult) ? fromResult : Array.isArray(payload.rows) ? payload.rows : []

return rows as Array<T>
}
finally {
clearTimeout(timeout)
}
}
