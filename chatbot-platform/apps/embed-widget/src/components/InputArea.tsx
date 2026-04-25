import { useState } from 'react'

interface Props {
  onSend: (text: string) => void
  disabled: boolean
}

export default function InputArea({ onSend, disabled }: Props) {
  const [text, setText] = useState('')

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const submit = () => {
    if (!text.trim() || disabled) return
    onSend(text.trim())
    setText('')
  }

  return (
    <div style={{ padding: '8px 12px', borderTop: '1px solid #eee', display: 'flex', gap: 8 }}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="Type a message…"
        rows={1}
        style={{
          flex: 1,
          resize: 'none',
          border: '1px solid #ddd',
          borderRadius: 8,
          padding: '8px 10px',
          fontSize: 14,
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />
      <button
        onClick={submit}
        disabled={disabled || !text.trim()}
        style={{
          background: '#6366f1',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          padding: '0 14px',
          cursor: 'pointer',
          fontSize: 18,
        }}
      >
        ➤
      </button>
    </div>
  )
}
