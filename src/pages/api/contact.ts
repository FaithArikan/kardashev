import type { NextApiRequest, NextApiResponse } from 'next'

import { query } from '@/lib/db'
import { EmailError, getEmailQuota, sendEmail } from '@/lib/modulify/email'
import { siteConfig } from '@/constants/site'

type FieldErrors = Partial<Record<'email' | 'message', string>>

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/
const WINDOW_MS = 10 * 60 * 1000
const LIMIT = 5
const attempts = new Map<string, Array<number>>()

const clean = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '')

const escapeHtml = (value: string): string => value
.replace(/&/g, '&amp;')
.replace(/</g, '&lt;')
.replace(/>/g, '&gt;')
.replace(/"/g, '&quot;')
.replace(/'/g, '&#39;')

const clientAddress = (req: NextApiRequest): string => {
const forwarded = req.headers['x-forwarded-for']
const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]

return (first || req.socket.remoteAddress || 'unknown').trim()
}

const tooManyAttempts = (address: string): boolean => {
const now = Date.now()
const recent = (attempts.get(address) ?? []).filter(time => now - time < WINDOW_MS)

if (recent.length >= LIMIT) {
attempts.set(address, recent)

return true
}

recent.push(now)
attempts.set(address, recent)

if (attempts.size > 5000) attempts.clear()

return false
}

// Receives a signal from the contact page: stores it, then emails the studio's own address,
// which is forwarded to the owner, with the sender as the reply-to
const handler = async (req: NextApiRequest, res: NextApiResponse): Promise<void> => {
if (req.method !== 'POST') {
res.setHeader('Allow', 'POST')
res.status(405).json({ message: 'Method not allowed.' })

return
}

const body = typeof req.body === 'object' && req.body !== null ? req.body as Record<string, unknown> : {}

// A filled hidden field means a bot: answer politely and keep nothing
if (clean(body.company, 200)) {
res.status(200).json({ ok: true })

return
}

const email = clean(body.email, 254)
const message = clean(body.message, 5000)
const name = clean(body.name, 120)
const errors: FieldErrors = {}

if (message.length < 2) errors.message = "Write something first."
if (!EMAIL_PATTERN.test(email)) errors.email = "We need an email address to reply to."

if (Object.keys(errors).length > 0) {
res.status(400).json({ message: errors.message ?? errors.email ?? "Check the message and try again.", errors })

return
}

if (tooManyAttempts(clientAddress(req))) {
res.status(429).json({ message: "That is a lot of signals in a short time. Please try again in a few minutes." })

return
}

let id: string | null = null
let stored = false

try {
const rows = await query<{ id: string }>(
'INSERT INTO contact_messages (name, email, project_type, message) VALUES (?, ?, ?, ?) RETURNING id',
[name, email, null, message]
)

id = rows[0]?.id ?? null
stored = true
}
catch (error) {
console.error('Signal could not be stored:', error)
}

let notified = false

try {
const { fromAddress } = await getEmailQuota()
const reference = id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
const sender = email.replace(/[\r\n]+/g, ' ')

await sendEmail({
to: fromAddress,
replyTo: email,
subject: `New signal from ${sender}`.slice(0, 200),
text: [
`New signal via the ${siteConfig.name} website`,
'',
`From: ${email}`,
'',
message,
'',
'Reply to this email to answer them directly.'
].join('\n'),
html: `
<div style="font-family:Georgia,'Times New Roman',serif;color:#141210;max-width:560px">
<p style="font:11px/1.5 'Courier New',monospace;color:#8a847a;margin:0 0 16px">New signal via the ${escapeHtml(siteConfig.name)} website</p>
<p style="font:14px/1.6 Arial,sans-serif;margin:0 0 24px">From <a ses:no-track href="mailto:${escapeHtml(email)}" style="color:#141210">${escapeHtml(email)}</a></p>
<p style="font-size:20px;line-height:1.5;white-space:pre-wrap;margin:0 0 28px">${escapeHtml(message)}</p>
<p style="font:12px/1.5 Arial,sans-serif;color:#8a847a;margin:0">Reply to this email to answer them directly.</p>
</div>
`,
tags: [{ name: 'type', value: 'signal' }],
idempotencyKey: `signal-${reference}`
})

notified = true
}
catch (error) {
if (error instanceof EmailError) console.error(`Signal notification failed (${error.status} ${error.code ?? ''}):`, error.message)
else console.error('Signal notification failed:', error)
}

if (!stored && !notified) {
res.status(503).json({ message: "Something interfered with the signal. Please try again in a moment." })

return
}

res.status(200).json({ ok: true })
}

export default handler
