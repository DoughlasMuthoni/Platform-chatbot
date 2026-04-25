import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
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

export default function ConversationDetailPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const [params] = useSearchParams()
  const workspaceId = params.get('workspace_id') ?? ''
  const navigate = useNavigate()

  const { data: conv, isLoading } = useQuery<ConversationDetail>({
    queryKey: ['conversation', conversationId],
    queryFn: () =>
      api.get(`/conversations/${conversationId}?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!conversationId && !!workspaceId,
  })

  if (isLoading) return <div className="text-center py-5">Loading…</div>
  if (!conv) return <div className="alert alert-danger">Conversation not found.</div>

  return (
    <div>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => navigate('/conversations')}>
          ← Back
        </button>
        <div>
          <h5 className="mb-0">Conversation</h5>
          <div className="text-muted small">
            Session <code>{conv.session_id.slice(0, 12)}…</code>
            {conv.visitor_domain && <> · {conv.visitor_domain}</>}
            {' · '}{new Date(conv.started_at).toLocaleString()}
          </div>
        </div>
        <span className={`badge ms-auto ${conv.status === 'active' ? 'bg-primary' : conv.status === 'completed' ? 'bg-success' : 'bg-secondary'}`}>
          {conv.status}
        </span>
      </div>

      <div className="d-flex flex-column gap-3" style={{ maxWidth: 720 }}>
        {conv.messages.map((msg) => (
          <div
            key={msg.id}
            className={`d-flex ${msg.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
          >
            <div style={{ maxWidth: '80%' }}>
              <div
                className={`rounded p-3 ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-white border'}`}
                style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}
              >
                {msg.content || <span className="text-muted fst-italic">(empty)</span>}
              </div>
              <div className="d-flex gap-3 mt-1" style={{ fontSize: 11 }}>
                <span className="text-muted">{new Date(msg.created_at).toLocaleTimeString()}</span>
                {msg.role === 'assistant' && (
                  <>
                    {msg.was_grounded !== null && (
                      <span className={msg.was_grounded ? 'text-success' : 'text-warning'}>
                        {msg.was_grounded ? 'grounded' : 'ungrounded'}
                      </span>
                    )}
                    {msg.latency_ms !== null && (
                      <span className="text-muted">{msg.latency_ms}ms</span>
                    )}
                    {msg.model_used && (
                      <span className="text-muted">{msg.model_used}</span>
                    )}
                  </>
                )}
              </div>
              {msg.role === 'assistant' && msg.retrieved_chunk_ids && msg.retrieved_chunk_ids.length > 0 && (
                <details className="mt-1">
                  <summary className="small text-muted" style={{ cursor: 'pointer' }}>
                    {msg.retrieved_chunk_ids.length} source chunk{msg.retrieved_chunk_ids.length !== 1 ? 's' : ''} used
                  </summary>
                  <div className="mt-1 ps-2">
                    {msg.retrieved_chunk_ids.map((id) => (
                      <div key={id} className="small text-muted font-monospace">{id}</div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
