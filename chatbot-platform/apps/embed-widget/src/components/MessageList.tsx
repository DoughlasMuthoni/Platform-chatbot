import { useEffect, useRef } from 'react'
import { useChatStore } from '../store/chatStore'
import MessageBubble from './MessageBubble'

const TYPING_KEYFRAMES = `
@keyframes chatbot-dot-bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-6px); opacity: 1; }
}
`

export default function MessageList() {
  const { messages, config, streaming } = useChatStore()
  const bottomRef = useRef<HTMLDivElement>(null)
  const isDark = config?.theme === 'dark'
  const brandColor = config?.brand_color || '#6366f1'

  const bg = isDark ? '#18181b' : '#F6F6F7'
  const textSecondary = isDark ? '#71717a' : '#94a3b8'
  const showTyping = streaming && messages[messages.length - 1]?.role === 'assistant' && messages[messages.length - 1]?.content === ''

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  return (
    <>
      <style>{TYPING_KEYFRAMES}</style>
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        background: bg,
        scrollbarWidth: 'thin',
        scrollbarColor: isDark ? '#3f3f46 transparent' : '#cbd5e1 transparent',
      }}>
        {messages.length === 0 && config && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '20px 16px', textAlign: 'center' }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${brandColor}22, ${brandColor}44)`,
              border: `2px solid ${brandColor}33`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              marginBottom: 12,
            }}>
              🤖
            </div>
            <div style={{ color: isDark ? '#e4e4e7' : '#1e293b', fontWeight: 600, fontSize: 15, marginBottom: 6 }}>
              {config.name}
            </div>
            <div style={{ color: textSecondary, fontSize: 13, lineHeight: 1.55, maxWidth: 260 }}>
              {config.welcome_message}
            </div>
            <div style={{
              marginTop: 16,
              padding: '6px 14px',
              borderRadius: 20,
              background: isDark ? '#27272a' : '#f1f5f9',
              color: textSecondary,
              fontSize: 11,
              border: `1px solid ${isDark ? '#3f3f46' : '#e2e8f0'}`,
            }}>
              💬 Ask me anything below
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} brandColor={brandColor} />
        ))}

        {/* Typing indicator */}
        {showTyping && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: `linear-gradient(135deg, ${brandColor}33, ${brandColor}55)`,
              border: `2px solid ${brandColor}44`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0,
            }}>🤖</div>
            <div style={{
              padding: '10px 16px',
              borderRadius: '18px 18px 18px 4px',
              background: isDark ? '#27272a' : '#f1f5f9',
              display: 'flex',
              gap: 5,
              alignItems: 'center',
            }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: isDark ? '#71717a' : '#94a3b8',
                  animation: `chatbot-dot-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </>
  )
}
