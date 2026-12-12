import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUp } from '@fortawesome/free-solid-svg-icons'
import { PHRASE_MAX_LENGTH } from '../lib/phraseModeration'
import '../stylesheets/append.css'

export default function Append() {
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    const phrase = value.trim()
    if (!phrase || loading) return
    setLoading(true)
    setStatus('Posting…')
    try {
      const response = await fetch('/api/append', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase }),
      })
      const result = await response.json() as { ok?: boolean; error?: string; notice?: string }
      if (!response.ok || result.ok !== true) throw new Error(result.error || `Submission failed (HTTP ${response.status}).`)
      setValue('')
      setStatus(result.notice ? `Added. ${result.notice}` : 'Added to the phrase list.')
      input.current?.focus()
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not add the phrase.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="append-stage">
    <form onSubmit={event => { event.preventDefault(); void submit() }}>
      <label htmlFor="phrase">Add a phrase to the homepage</label>
      <input id="phrase" ref={input} aria-label="Phrase" readOnly={loading}
        placeholder="type something…" value={value} maxLength={PHRASE_MAX_LENGTH}
        style={{ fontSize: `clamp(24px, ${Math.min(10, 152 / Math.max(1, value.length))}vw, 16dvh)` }}
        onChange={event => { setValue(event.target.value); setStatus('') }} />
      <div className="append-actions">
        <span>{value.length} / {PHRASE_MAX_LENGTH}</span>
        <button disabled={loading || !value.trim()}>{loading ? 'Posting…' : <>Add phrase <FontAwesomeIcon icon={faArrowUp} transform="rotate-45" /></>}</button>
      </div>
      <p role="status">{status || 'Keep it short so it fits on the wheel.'}</p>
    </form>
  </main>
}
