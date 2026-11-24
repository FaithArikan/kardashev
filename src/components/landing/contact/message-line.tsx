import type { FC, FormEvent, KeyboardEvent, ReactNode } from 'react'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { setBoost } from '@/lib/universe/store'
import Gravity from '@/components/universe/gravity'
import { CONTACT_EMAIL_PROMPT, CONTACT_PROMPT, CONTACT_RECEIVED } from '@/constants/site'

type Status = 'idle' | 'sending' | 'sent'

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/

// How long the typed text takes to fade into the shadow before "Received." appears
const TRANSMIT_MS = 1300

// The message is typed straight into one very large line inside the eclipse,
// with a single thin line beneath it for the email
export const MessageLine: FC = (): ReactNode => {
const [message, setMessage] = useState('')
const [email, setEmail] = useState('')
const [company, setCompany] = useState('')
const [status, setStatus] = useState<Status>('idle')
const [error, setError] = useState<string | null>(null)
const [focused, setFocused] = useState(false)
const messageRef = useRef<HTMLTextAreaElement>(null)
const emailRef = useRef<HTMLInputElement>(null)
const timerRef = useRef(0)

// The line grows with what is typed, up to a few lines, then scrolls
useEffect(() => {
const node = messageRef.current

if (!node) return

node.style.height = 'auto'
node.style.height = `${node.scrollHeight}px`
}, [message])

useEffect(() => () => {
window.clearTimeout(timerRef.current)
setBoost(0)
}, [])

const ready = message.trim().length >= 2 && EMAIL_PATTERN.test(email.trim())

const onMessageKey = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
if (event.key !== 'Enter' || event.shiftKey) return

event.preventDefault()
emailRef.current?.focus()
}

const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
event.preventDefault()

if (status !== 'idle') return

if (message.trim().length < 2) {
setError("Write something first.")
messageRef.current?.focus()

return
}

if (!EMAIL_PATTERN.test(email.trim())) {
setError("We need an email address to reply to.")
emailRef.current?.focus()

return
}

setError(null)
setStatus('sending')
setBoost(1)

const started = performance.now()

try {
const response = await fetch('/api/contact', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ message: message.trim(), email: email.trim(), company })
})

const data = (await response.json().catch(() => null)) as { message?: string } | null

if (!response.ok) throw new Error(data?.message || "Something interfered with the message. Please try again.")

timerRef.current = window.setTimeout(() => {
setStatus('sent')
setBoost(0)
}, Math.max(0, TRANSMIT_MS - (performance.now() - started)))
}
catch (caught) {
setBoost(0)
setStatus('idle')
setError(caught instanceof Error && caught.message ? caught.message : "Something interfered with the message. Please try again.")
}
}

if (status === 'sent') {
return (
<div role='status' className='flex w-full flex-col items-center px-6 text-center'>
<Gravity as='p' kind='text' fall={false} className='display-serif text-[clamp(3rem,7vw,7.5rem)] text-flare'>
{CONTACT_RECEIVED}
</Gravity>
</div>
)
}

const sending = status === 'sending'

return (
<form onSubmit={submit} noValidate className='flex w-full flex-col items-center px-6 text-center drop-shadow-[0_1px_14px_rgba(0,0,0,0.95)]'>
<div className={cn('relative w-full max-w-[min(68rem,88vw)]', sending && 'umbra-transmit')}>
<label htmlFor='signal-message' className='sr-only'>
Your message
</label>

{message === '' && !focused && (
<p
aria-hidden='true'
className='display-serif pointer-events-none absolute inset-x-0 top-0 text-[clamp(2.25rem,5.4vw,6rem)] leading-[1.08] text-foreground/70'
>
{CONTACT_PROMPT}
<span className='umbra-caret ml-[0.06em] inline-block h-[0.78em] w-px translate-y-[0.06em] bg-flare' />
</p>
)}

<textarea
ref={messageRef}
id='signal-message'
name='message'
rows={1}
maxLength={5000}
value={message}
disabled={sending}
onChange={event => {
setMessage(event.target.value)
if (error) setError(null)
}}
onKeyDown={onMessageKey}
onFocus={() => setFocused(true)}
onBlur={() => setFocused(false)}
className='display-serif block max-h-[3.4em] w-full resize-none overflow-y-auto bg-transparent text-center text-[clamp(2.25rem,5.4vw,6rem)] leading-[1.08] text-foreground caret-corona outline-none no-scrollbar'
/>
</div>

<div className={cn('mt-[6vh] flex w-[min(22rem,80vw)] flex-col items-center gap-6', sending && 'umbra-transmit')}>
<label htmlFor='signal-email' className='sr-only'>
Your email
</label>

<input
ref={emailRef}
id='signal-email'
name='email'
type='email'
autoComplete='email'
inputMode='email'
maxLength={254}
placeholder={CONTACT_EMAIL_PROMPT}
value={email}
disabled={sending}
onChange={event => {
setEmail(event.target.value)
if (error) setError(null)
}}
className='w-full border-b border-foreground/45 bg-transparent pb-2 text-center font-serif text-[1.125rem] font-light text-foreground caret-corona outline-none transition-colors duration-500 placeholder:text-foreground/70 focus:border-flare md:text-[1.25rem]'
/>

<input
type='text'
name='company'
tabIndex={-1}
autoComplete='off'
aria-hidden='true'
value={company}
onChange={event => setCompany(event.target.value)}
className='absolute -left-[9999px] h-px w-px opacity-0'
/>

<button
type='submit'
disabled={sending}
className={cn(
'label-caps link-line transition-[color,opacity] duration-500',
ready ? 'text-flare' : 'text-foreground/85 hover:text-flare'
)}
>
{sending ? "Sending" : "Send"}
</button>
</div>

<p aria-live='polite' className='mono-note mt-5 min-h-[1.6em] text-muted-foreground'>
{error}
</p>
</form>
)
}
