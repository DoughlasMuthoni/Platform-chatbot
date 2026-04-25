import { useEffect, useRef } from 'react'
import { useChatStore } from '../store/chatStore'
import MessageBubble from './MessageBubble'

export default function MessageList() {
  const { messages, config, streaming } = useChatStore()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {messages.length === 0 && config && (
        <div style={{ color: '#666', fontSize: 14, textAlign: 'center', marginTop: 20 }}>
          {config.welcome_message}
        </div>
      )}
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} brandColor={config?.brand_color || '#6366f1'} />
      ))}
      {streaming && messages[messages.length - 1]?.role === 'assistant' && messages[messages.length - 1]?.content === '' && (
        <div style={{ fontSize: 20, color: '#999' }}>●●●</div>
      )}
      <div ref={bottomRef} />
    </div>
  )
}
