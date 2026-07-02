import { useState } from 'react'
import { submitLead } from '../api/widgetApi'
import { useChatStore } from '../store/chatStore'

interface Props {
  apiBase: string
}

export default function LeadCaptureForm({ apiBase }: Props) {
  const { sessionToken, setShowLeadForm } = useChatStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sessionToken || !name.trim() || !email.trim()) return
    setLoading(true)
    try {
      await submitLead(sessionToken, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message: message.trim(),
        page_url: window.location.href,
      }, apiBase)
      setSubmitted(true)
    } catch {
      // silently ignore — form stays open so user can retry
    } finally {
      setLoading(false)
    }
  }

  const style = {
    form: {
      margin: '8px 12px',
      padding: '12px',
      background: '#f8f9fa',
      borderRadius: 8,
      border: '1px solid #e0e0e0',
      fontSize: 13,
    } as React.CSSProperties,
    label: { display: 'block', marginBottom: 4, color: '#555', fontWeight: 500 } as React.CSSProperties,
    input: {
      width: '100%',
      padding: '6px 8px',
      borderRadius: 6,
      border: '1px solid #ccc',
      fontSize: 13,
      marginBottom: 8,
      boxSizing: 'border-box',
    } as React.CSSProperties,
    btn: {
      width: '100%',
      padding: '7px',
      borderRadius: 6,
      border: 'none',
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: 600,
    } as React.CSSProperties,
  }

  if (submitted) {
    return (
      <div style={{ ...style.form, textAlign: 'center', color: '#2e7d32' }}>
        ✓ Thanks! We'll be in touch soon.
        <button
          onClick={() => setShowLeadForm(false)}
          style={{ display: 'block', margin: '8px auto 0', background: 'none', border: 'none', color: '#888', fontSize: 12, cursor: 'pointer' }}
        >
          Dismiss
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={style.form}>
      <div style={{ marginBottom: 8, fontWeight: 600, color: '#333' }}>Leave your contact details</div>
      <label style={style.label}>Name *</label>
      <input style={style.input} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required />
      <label style={style.label}>Email *</label>
      <input style={style.input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
      <label style={style.label}>Phone (optional)</label>
      <input style={style.input} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 555 000 0000" />
      <label style={style.label}>Message (optional)</label>
      <textarea
        style={{ ...style.input, resize: 'none', minHeight: 60 }}
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Is there anything else to add?"
      />
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => setShowLeadForm(false)}
          style={{ ...style.btn, flex: 1, background: '#e0e0e0', color: '#555' }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !name.trim() || !email.trim()}
          style={{ ...style.btn, flex: 2, background: '#1976d2', color: '#fff', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
      </div>
    </form>
  )
}
