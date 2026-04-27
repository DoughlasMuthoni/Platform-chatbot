import { useChatStore } from '../store/chatStore'
import MessageList from './MessageList'
import InputArea from './InputArea'
import LeadCaptureForm from './LeadCaptureForm'
import { sendMessage } from '../api/widgetApi'

interface Props {
  onClose: () => void
  apiBase: string
}

export default function ChatPanel({ onClose, apiBase }: Props) {
  const { config, sessionToken, messages, addMessage, updateLastAssistantMessage, setStreaming, streaming, showLeadForm, setShowLeadForm } = useChatStore()

  const handleSend = async (text: string) => {
    if (!sessionToken || streaming) return
    const userMsg = { id: crypto.randomUUID(), role: 'user' as const, content: text }
    addMessage(userMsg)
    setStreaming(true)

    const assistantMsg = { id: crypto.randomUUID(), role: 'assistant' as const, content: '' }
    addMessage(assistantMsg)

    const history = messages.slice(-20).map((m) => ({ role: m.role, content: m.content }))

    try {
      const reader = await sendMessage(sessionToken, text, history, apiBase)
      const decoder = new TextDecoder()
      let buffer = ''
      let fullContent = ''

      const cleanForDisplay = (text: string) =>
        text.split('[REQUEST_CONTACT]')[0].replace(/\n?📄[^\n]*/g, '').trimEnd()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const evt = JSON.parse(line.slice(6))
            if (evt.type === 'token') {
              fullContent += evt.data
              updateLastAssistantMessage(cleanForDisplay(fullContent))
            } else if (evt.type === 'correct') {
              fullContent = evt.data
              updateLastAssistantMessage(fullContent)
            } else if (evt.type === 'metadata') {
              updateLastAssistantMessage(cleanForDisplay(fullContent), evt.data.citations)
              if (evt.data.unresolved || evt.data.show_lead_form) setShowLeadForm(true)
            }
          } catch {}
        }
      }
    } finally {
      setStreaming(false)
    }
  }

  if (!config) return null

  return (
    <div style={{
      width: 360,
      height: 520,
      marginBottom: 12,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
      background: '#fff',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{ background: config.brand_color, color: '#fff', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 600 }}>{config.name}</span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 18 }}>✕</button>
      </div>
      <MessageList />
      {showLeadForm && <LeadCaptureForm apiBase={apiBase} />}
      <InputArea onSend={handleSend} disabled={streaming} />
    </div>
  )
}
