import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { MessageSquare, ChevronRight, Search } from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'
import EmptyState from '../components/EmptyState'
import SkeletonRows from '../components/SkeletonRows'

interface Conversation {
  id: string
  session_id: string
  status: string
  message_count: number
  visitor_domain: string | null
  started_at: string
  last_message_at: string | null
}

const STATUS_OPTS = [
  { value: '',          label: 'All' },
  { value: 'active',    label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'abandoned', label: 'Abandoned' },
  { value: 'flagged',   label: 'Flagged' },
]

const STATUS_BADGE: Record<string, { cls: string; label: string }> = {
  active:    { cls: 'bg-primary bg-opacity-10 text-primary',     label: 'Active' },
  completed: { cls: 'bg-success bg-opacity-10 text-success',     label: 'Completed' },
  abandoned: { cls: 'bg-secondary bg-opacity-10 text-secondary', label: 'Abandoned' },
  flagged:   { cls: 'bg-warning bg-opacity-10 text-warning',     label: 'Flagged' },
}

function timeAgo(str: string) {
  const diff = Date.now() - new Date(str).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7)  return `${days}d ago`
  return new Date(str).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function fmtDate(str: string) {
  return new Date(str).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function ConversationsPage() {
  const workspaceId = useWorkspaceId()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const { data: convs = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ['conversations', workspaceId, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ workspace_id: workspaceId })
      if (statusFilter) params.set('status', statusFilter)
      return api.get(`/conversations?${params}`).then((r) => r.data)
    },
    enabled: !!workspaceId,
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return convs
    return convs.filter(
      (c) =>
        c.session_id.toLowerCase().includes(q) ||
        (c.visitor_domain ?? '').toLowerCase().includes(q),
    )
  }, [convs, search])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Conversations</h1>
          <p className="page-subtitle">
            Chat sessions from your embedded bots
            {!isLoading && (
              <span className="ms-2 text-muted" style={{ fontSize: 12 }}>
                · {filtered.length}{convs.length !== filtered.length ? ` of ${convs.length}` : ''} total
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Filters bar */}
      <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
        {/* Search */}
        <div className="position-relative" style={{ minWidth: 220 }}>
          <Search
            size={13}
            className="position-absolute text-muted"
            style={{ left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Search session or domain…"
            style={{ paddingLeft: 30, borderRadius: 20 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status pills */}
        <div className="d-flex gap-1 flex-wrap">
          {STATUS_OPTS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className="btn btn-sm"
              style={{
                borderRadius: 20,
                fontSize: 12,
                padding: '3px 12px',
                fontWeight: statusFilter === opt.value ? 600 : 400,
                background: statusFilter === opt.value ? '#6366f1' : 'transparent',
                color: statusFilter === opt.value ? '#fff' : 'var(--bs-secondary-color)',
                border: statusFilter === opt.value ? '1px solid #6366f1' : '1px solid var(--bs-border-color)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Session</th>
              <th>Status</th>
              <th>Messages</th>
              <th>Domain</th>
              <th>Started</th>
              <th>Last Active</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows cols={7} rows={5} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmptyState
                    icon={<MessageSquare size={24} color="#6366f1" />}
                    title={search ? 'No matches found' : 'No conversations yet'}
                    description={
                      search
                        ? `No sessions match "${search}". Try a different search term.`
                        : 'Conversations appear here once visitors start chatting with your bots.'
                    }
                  />
                </td>
              </tr>
            ) : (
              filtered.map((c) => {
                const badge = STATUS_BADGE[c.status] ?? { cls: 'bg-secondary bg-opacity-10 text-secondary', label: c.status }
                return (
                  <tr
                    key={c.id}
                    className="clickable-row"
                    onClick={() => navigate(`/conversations/${c.id}?workspace_id=${workspaceId}`)}
                  >
                    <td>
                      <span
                        className="text-muted"
                        style={{ fontFamily: 'monospace', fontSize: 12, letterSpacing: '-0.02em' }}
                        title={c.session_id}
                      >
                        {c.session_id.slice(0, 8)}…
                      </span>
                    </td>
                    <td>
                      <span className={`badge fw-medium ${badge.cls}`} style={{ fontSize: 11 }}>
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <span className="d-inline-flex align-items-center gap-1 small text-muted">
                        <MessageSquare size={12} />
                        {c.message_count}
                      </span>
                    </td>
                    <td className="small text-muted">{c.visitor_domain || '—'}</td>
                    <td>
                      <span className="small text-muted" title={fmtDate(c.started_at)}>
                        {timeAgo(c.started_at)}
                      </span>
                    </td>
                    <td>
                      <span className="small text-muted" title={c.last_message_at ? fmtDate(c.last_message_at) : undefined}>
                        {c.last_message_at ? timeAgo(c.last_message_at) : '—'}
                      </span>
                    </td>
                    <td><ChevronRight size={14} className="text-muted" /></td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
