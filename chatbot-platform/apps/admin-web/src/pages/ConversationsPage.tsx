import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

interface Conversation {
  id: string
  session_id: string
  status: string
  message_count: number
  visitor_domain: string | null
  started_at: string
  last_message_at: string | null
}

const STATUS_COLORS: Record<string, string> = {
  active: 'primary', completed: 'success', abandoned: 'secondary', flagged: 'warning',
}

export default function ConversationsPage() {
  const workspaceId = useWorkspaceId()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('')

  const { data: convs = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ['conversations', workspaceId, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ workspace_id: workspaceId })
      if (statusFilter) params.set('status', statusFilter)
      return api.get(`/conversations?${params}`).then((r) => r.data)
    },
    enabled: !!workspaceId,
  })

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Conversations</h4>
        <select
          className="form-select form-select-sm"
          style={{ width: 160 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="abandoned">Abandoned</option>
          <option value="flagged">Flagged</option>
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-5">Loading…</div>
      ) : convs.length === 0 ? (
        <div className="card p-5 text-center text-muted">
          <div className="fs-1 mb-3">💬</div>
          <p>No conversations yet. Conversations will appear here once visitors use your chatbot.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>Session</th>
                <th>Status</th>
                <th>Messages</th>
                <th>Domain</th>
                <th>Started</th>
                <th>Last Message</th>
              </tr>
            </thead>
            <tbody>
              {convs.map((c) => (
                <tr
                  key={c.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/conversations/${c.id}?workspace_id=${workspaceId}`)}
                >
                  <td><code className="small">{c.session_id.slice(0, 12)}…</code></td>
                  <td>
                    <span className={`badge bg-${STATUS_COLORS[c.status] ?? 'secondary'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td>{c.message_count}</td>
                  <td className="small">{c.visitor_domain || '—'}</td>
                  <td className="small text-muted">{new Date(c.started_at).toLocaleString()}</td>
                  <td className="small text-muted">
                    {c.last_message_at ? new Date(c.last_message_at).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
