import { useChatStore } from '../store/chatStore'
import MessageList from './MessageList'
import InputArea from './InputArea'
import LeadCaptureForm from './LeadCaptureForm'
import { sendMessage } from '../api/widgetApi'

interface Props {
  onClose: () => void
  apiBase: string
}

const PANEL_STYLES = `
@keyframes chatbot-panel-in {
  from { opacity: 0; transform: translateY(18px) scale(0.95); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes chatbot-online-pulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(74,222,128,0.6); }
  50%       { opacity: 0.85; box-shadow: 0 0 0 5px rgba(74,222,128,0); }
}
`

function lighten(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (num >> 16) + amount)
  const g = Math.min(255, ((num >> 8) & 0xff) + amount)
  const b = Math.min(255, (num & 0xff) + amount)
  return `rgb(${r},${g},${b})`
}

function IconClose() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 3L13 13M13 3L3 13" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function IconMinimize() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 8h10" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default function ChatPanel({ onClose, apiBase }: Props) {
  const {
    config, sessionToken, messages, addMessage,
    updateLastAssistantMessage, setStreaming, streaming,
    showLeadForm, setShowLeadForm,
  } = useChatStore()

  const isDark      = config?.theme === 'dark'
  const bg          = isDark ? '#18181b' : '#ffffff'
  const border      = isDark ? '#2e2e32' : '#e5e7eb'
  const brandColor  = config?.brand_color || '#6366f1'
  const botName     = config?.name || 'Assistant'
  // First letter of bot name for avatar
  const initial     = botName.trim().charAt(0).toUpperCase()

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
    <>
      <style>{PANEL_STYLES}</style>

      <div style={{
        width: 'min(370px, calc(100vw - 24px))',
        height: 'min(560px, calc(100vh - 110px))',
        marginBottom: 14,
        borderRadius: 20,
        boxShadow: isDark
          ? '0 24px 64px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5)'
          : '0 24px 64px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.08)',
        background: bg,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'chatbot-panel-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        border: `1px solid ${border}`,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}>

        {/* ── Header ── */}
        <div style={{
          background: `linear-gradient(135deg, ${lighten(brandColor, 30)} 0%, ${brandColor} 50%, ${lighten(brandColor, -25)} 100%)`,
          padding: '14px 14px 14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          position: 'relative',
          flexShrink: 0,
        }}>
          {/* Subtle radial shine overlay */}
          <div style={{
            position: 'absolute', inset: 0,
            background: 'radial-gradient(ellipse at 20% 50%, rgba(255,255,255,0.18) 0%, transparent 65%)',
            pointerEvents: 'none',
          }} />

          {/* Bot avatar — initials circle */}
          <div style={{
            width: 42,
            height: 42,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.22)',
            border: '2px solid rgba(255,255,255,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            backdropFilter: 'blur(4px)',
            position: 'relative',
            zIndex: 1,
          }}>
            <span style={{
              color: '#fff',
              fontWeight: 800,
              fontSize: 18,
              letterSpacing: '-0.02em',
              lineHeight: 1,
              textShadow: '0 1px 3px rgba(0,0,0,0.25)',
            }}>
              {initial}
            </span>
          </div>

          {/* Name + status */}
          <div style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: 1 }}>
            <div style={{
              color: '#fff',
              fontWeight: 700,
              fontSize: 15.5,
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              textShadow: '0 1px 3px rgba(0,0,0,0.2)',
            }}>
              {botName}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
              {/* Pulsing green dot */}
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: '#4ade80',
                animation: 'chatbot-online-pulse 2s ease-in-out infinite',
                flexShrink: 0,
              }} />
              <span style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12, fontWeight: 500 }}>
                Online · Replies instantly
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 4, position: 'relative', zIndex: 1 }}>
            {/* Minimize */}
            <button
              onClick={onClose}
              title="Minimize"
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff',
                cursor: 'pointer',
                width: 32, height: 32,
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'background 0.15s, transform 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.28)'
                e.currentTarget.style.transform = 'scale(1.08)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.15)'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            >
              <IconMinimize />
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              title="Close"
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff',
                cursor: 'pointer',
                width: 32, height: 32,
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'background 0.15s, transform 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(239,68,68,0.55)'
                e.currentTarget.style.transform = 'scale(1.08)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.15)'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            >
              <IconClose />
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <MessageList />
        {showLeadForm && <LeadCaptureForm apiBase={apiBase} />}
        <InputArea onSend={handleSend} disabled={streaming} />

        {/* ── Footer branding ── */}
        <div style={{
          textAlign: 'center',
          padding: '5px 0 7px',
          fontSize: 10.5,
          color: isDark ? '#3f3f46' : '#d1d5db',
          letterSpacing: '0.02em',
          userSelect: 'none',
          flexShrink: 0,
        }}>
          Powered by <span style={{ fontWeight: 600 }}>ChatBot Platform</span>
        </div>
      </div>
    </>
  )
}
