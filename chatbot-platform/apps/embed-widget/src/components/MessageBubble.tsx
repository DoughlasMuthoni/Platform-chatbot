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
      </div>
    </div>
  )
}
