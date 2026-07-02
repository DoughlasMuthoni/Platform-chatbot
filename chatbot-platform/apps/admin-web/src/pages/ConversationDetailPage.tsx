import { useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle, AlertCircle, Clock, Cpu, Copy, Check, BookOpen, MessageSquare, Globe } from 'lucide-react'
import api from '../lib/api'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  retrieved_chunk_ids: string[] | null
  was_grounded: boolean | null
  model_used: string | null
  latency_ms: number | null
  created_at: string
}

interface ConversationDetail {
  id: string
  session_id: string
  status: string
  message_count: number
  visitor_domain: string | null
  started_at: string
  messages: Message[]
}

const STATUS_BADGE: Record<string, string> = {
  active:    'bg-primary bg-opacity-10 text-primary',
  completed: 'bg-success bg-opacity-10 text-success',
  abandoned: 'bg-secondary bg-opacity-10 text-secondary',
  flagged:   'bg-warning bg-opacity-10 text-warning',
}

function CopyMsgButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      title="Copy message"
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '2px 4px',
        borderRadius: 4,
        color: copied ? '#22c55e' : '#94a3b8',
        transition: 'color 0.15s',
        lineHeight: 1,
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  )
}

export default function ConversationDetailPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const [params] = useSearchParams()
  const workspaceId = params.get('workspace_id') ?? ''
  const navigate = useNavigate()

  const { data: conv, isLoading, isError } = useQuery<ConversationDetail>({
    queryKey: ['conversation', conversationId],
    queryFn: () =>
      api.get(`/conversations/${conversationId}?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!conversationId && !!workspaceId,
  })

  if (isLoading) {
    return (
      <div>
        {/* Header skeleton */}
        <div className="d-flex align-items-center gap-3 mb-4">
          <div className="skeleton" style={{ width: 72, height: 32, borderRadius: 8 }} />
          <div>
            <div className="skeleton mb-1" style={{ width: 180, height: 18 }} />
            <div className="skeleton" style={{ width: 260, height: 13 }} />
          </div>
        </div>
        {/* Message skeletons — alternating user/assistant */}
        {(['start', 'end', 'start', 'end', 'start'] as const).map((align, i) => (
          <div key={i} className={`d-flex mb-3 ${align === 'end' ? 'justify-content-end' : 'justify-content-start'}`}>
            <div
              className="skeleton"
              style={{
                width: `${38 + (i % 3) * 12}%`,
                height: 56 + (i % 2) * 18,
                borderRadius: 14,
              }}
            />
          </div>
        ))}
      </div>
    )
  }

  if (isError || !conv) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center">
        <AlertCircle size={40} color="#ef4444" className="mb-3" />
        <h5 className="fw-bold mb-1">Conversation not found</h5>
        <p className="text-muted mb-3" style={{ fontSize: 13 }}>
          This conversation may have been deleted or you don't have access.
        </p>
        <button
          className="btn btn-sm btn-outline-secondary btn-icon"
          onClick={() => navigate(`/conversations?workspace_id=${workspaceId}`)}
        >
          <ArrowLeft size={13} /> Back to Conversations
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="d-flex align-items-start gap-3 mb-4">
        <button
          className="btn btn-sm btn-outline-secondary btn-icon flex-shrink-0"
          style={{ marginTop: 2 }}
          onClick={() => navigate(`/conversations?workspace_id=${workspaceId}`)}
        >
          <ArrowLeft size={13} /> Back
        </button>

        <div className="flex-grow-1 min-w-0">
          <div className="d-flex align-items-center gap-2 mb-1">
            <h5 className="mb-0 fw-bold">Conversation</h5>
            <span
              className={`badge fw-medium ${STATUS_BADGE[conv.status] ?? 'bg-secondary bg-opacity-10 text-secondary'}`}
              style={{ fontSize: 11 }}
            >
              {conv.status}
            </span>
          </div>

          <div className="d-flex align-items-center gap-3 flex-wrap" style={{ fontSize: 12, color: 'var(--bs-secondary-color)' }}>
            <span className="d-inline-flex align-items-center gap-1">
              <MessageSquare size={11} />
              {conv.message_count} messages
            </span>
            {conv.visitor_domain && (
              <span className="d-inline-flex align-items-center gap-1">
                <Globe size={11} />
                {conv.visitor_domain}
              </span>
            )}
            <span className="d-inline-flex align-items-center gap-1">
              <Clock size={11} />
              {new Date(conv.started_at).toLocaleString(undefined, {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </span>
            <span
              title={conv.session_id}
              style={{ fontFamily: 'monospace', fontSize: 11, opacity: 0.6 }}
            >
              {conv.session_id.slice(0, 16)}…
            </span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="d-flex flex-column gap-3" style={{ maxWidth: 740 }}>
        {conv.messages.map((msg) => (
          <div
            key={msg.id}
            className={`d-flex flex-column ${msg.role === 'user' ? 'align-items-end' : 'align-items-start'}`}
          >
            <div className={`chat-bubble ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'}`}
              style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
            >
              {msg.content || <em className="opacity-50">(empty)</em>}
            </div>

            {/* Meta row */}
            <div className={`chat-meta d-flex align-items-center gap-2 flex-wrap ${msg.role === 'user' ? 'justify-content-end' : ''}`}>
              <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>

              {msg.role === 'assistant' && (
                <>
                  {msg.was_grounded !== null && (
                    <span className={`d-inline-flex align-items-center gap-1 ${msg.was_grounded ? 'text-success' : 'text-warning'}`}>
                      {msg.was_grounded
                        ? <><CheckCircle size={11} /> grounded</>
                        : <><AlertCircle size={11} /> ungrounded</>}
                    </span>
                  )}
                  {msg.latency_ms !== null && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <Clock size={11} /> {msg.latency_ms}ms
                    </span>
                  )}
                  {msg.model_used && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <Cpu size={11} /> {msg.model_used.split('-').slice(0, 3).join('-')}
                    </span>
                  )}
                  {msg.retrieved_chunk_ids && msg.retrieved_chunk_ids.length > 0 && (
                    <details style={{ display: 'inline' }}>
                      <summary
                        className="d-inline-flex align-items-center gap-1"
                        style={{ cursor: 'pointer', userSelect: 'none', listStyle: 'none', fontSize: 11, color: '#6366f1' }}
                      >
                        <BookOpen size={11} />
                        {msg.retrieved_chunk_ids.length} source{msg.retrieved_chunk_ids.length !== 1 ? 's' : ''} used
                      </summary>
                      <div
                        className="mt-1 p-2"
                        style={{
                          background: '#f8fafc',
                          border: '1px solid var(--bs-border-color)',
                          borderRadius: 6,
                          fontSize: 10,
                          fontFamily: 'monospace',
                          lineHeight: 1.8,
                        }}
                      >
                        {msg.retrieved_chunk_ids.map((id) => (
                          <div key={id} className="text-muted">{id}</div>
                        ))}
                      </div>
                    </details>
                  )}
                </>
              )}

              <CopyMsgButton text={msg.content} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
