interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: any[]
}

interface Props {
  message: Message
  brandColor: string
}

export default function MessageBubble({ message, brandColor }: Props) {
  const isUser = message.role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div style={{
        maxWidth: '80%',
        padding: '8px 12px',
        borderRadius: isUser ? '12px 12px 0 12px' : '12px 12px 12px 0',
        background: isUser ? brandColor : '#f0f0f0',
        color: isUser ? '#fff' : '#333',
        fontSize: 14,
        lineHeight: 1.5,
        whiteSpace: 'pre-wrap',
      }}>
        {message.content}
        {message.citations && message.citations.length > 0 && (
          <div style={{ marginTop: 8, borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: 6 }}>
            {message.citations.map((c: any, i: number) => (
              <div key={i} style={{ fontSize: 11, color: isUser ? 'rgba(255,255,255,0.8)' : '#888', marginTop: 2 }}>
                📄 {c.source_name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
