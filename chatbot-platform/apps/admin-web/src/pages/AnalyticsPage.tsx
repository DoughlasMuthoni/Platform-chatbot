import { useQuery } from '@tanstack/react-query'
import { MessageSquare, Mail, HelpCircle, Users, Bot, CheckCircle, XCircle, Clock, AlertTriangle, BookOpen, TrendingUp } from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

interface BotItem {
  id: string
  name: string
  brand_color: string | null
  is_active: boolean
}

interface Source {
  id: string
  name: string
  source_type: string
  status: string
  chunk_count: number | null
}

interface Lead {
  id: string
  status: string
}

function StatCard({ label, value, icon, color, bg }: {
  label: string; value: number; icon: React.ReactNode; color: string; bg: string
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-icon" style={{ background: bg }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="stat-card-value">{value ?? 0}</div>
      <p className="stat-card-label">{label}</p>
    </div>
  )
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.4s' }} />
      </div>
      <span style={{ fontSize: 12, color: '#64748b', width: 28, textAlign: 'right', flexShrink: 0 }}>{value}</span>
    </div>
  )
}

const SOURCE_STATUS_COLOR: Record<string, string> = {
  indexed: '#22c55e',
  pending: '#f59e0b',
  processing: '#0ea5e9',
  failed: '#ef4444',
}

const SOURCE_STATUS_ICON: Record<string, React.ReactNode> = {
  indexed:    <CheckCircle size={13} color="#22c55e" />,
  pending:    <Clock size={13} color="#f59e0b" />,
  processing: <Clock size={13} color="#0ea5e9" />,
  failed:     <AlertTriangle size={13} color="#ef4444" />,
}

export default function AnalyticsPage() {
  const workspaceId = useWorkspaceId()

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => api.get(`/analytics/overview?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const { data: bots = [], isLoading: botsLoading } = useQuery<BotItem[]>({
    queryKey: ['bots', workspaceId],
    queryFn: () => api.get(`/bots?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const { data: sources = [], isLoading: sourcesLoading } = useQuery<Source[]>({
    queryKey: ['sources', workspaceId],
    queryFn: () => api.get(`/sources?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const { data: leads = [], isLoading: leadsLoading } = useQuery<Lead[]>({
    queryKey: ['leads', workspaceId],
    queryFn: () => api.get(`/leads?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const stats = [
    { label: 'Total Conversations', value: data?.total_conversations ?? 0, icon: <MessageSquare size={18} />, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
    { label: 'Total Messages',      value: data?.total_messages ?? 0,      icon: <Mail size={18} />,          color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)' },
    { label: 'Unresolved Queries',  value: data?.unresolved_count ?? 0,    icon: <HelpCircle size={18} />,    color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    { label: 'Leads Captured',      value: data?.lead_count ?? 0,          icon: <Users size={18} />,         color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
  ]

  const topQueries: Array<{ query: string; count: number }> = data?.top_queries ?? []
  const maxCount = topQueries.length ? Math.max(...topQueries.map((q) => q.count)) : 1

  const resolutionRate = data?.total_messages && data?.unresolved_count != null
    ? Math.max(0, Math.round(((data.total_messages - data.unresolved_count) / data.total_messages) * 100))
    : null

  // Source status counts
  const sourceCounts = sources.reduce<Record<string, number>>((acc, s) => {
    acc[s.status] = (acc[s.status] ?? 0) + 1
    return acc
  }, {})
  const totalChunks = sources.reduce((sum, s) => sum + (s.chunk_count ?? 0), 0)

  // Lead pipeline
  const leadCounts = leads.reduce<Record<string, number>>((acc, l) => {
    acc[l.status] = (acc[l.status] ?? 0) + 1
    return acc
  }, {})
  const LEAD_STAGES = [
    { key: 'new',       label: 'New',       color: '#6366f1' },
    { key: 'contacted', label: 'Contacted', color: '#0ea5e9' },
    { key: 'closed',    label: 'Closed',    color: '#64748b' },
  ]
  const maxLeads = Math.max(...LEAD_STAGES.map((s) => leadCounts[s.key] ?? 0), 1)

  if (isLoading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Analytics</h1>
        </div>
        <div className="row g-3">
          {[1,2,3,4].map((i) => (
            <div key={i} className="col-6 col-lg-3">
              <div className="stat-card">
                <div className="skeleton mb-3" style={{ width: 40, height: 40, borderRadius: 10 }} />
                <div className="skeleton mb-2" style={{ width: 70, height: 28 }} />
                <div className="skeleton" style={{ width: 110, height: 14 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Performance overview for your workspace</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div key={s.label} className="col-6 col-lg-3">
            <StatCard {...s} />
          </div>
        ))}
      </div>

      {/* Resolution Rate + Top Queries */}
      <div className="row g-3 mb-4">
        {resolutionRate !== null && (
          <div className="col-md-4">
            <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
              <div className="card-body">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <TrendingUp size={15} color="#6366f1" />
                  <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Resolution Rate</h6>
                </div>
                <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: resolutionRate >= 70 ? '#22c55e' : resolutionRate >= 40 ? '#f59e0b' : '#ef4444' }}>
                  {resolutionRate}%
                </div>
                <div className="progress mt-3" style={{ height: 6, borderRadius: 3 }}>
                  <div
                    className="progress-bar"
                    style={{
                      width: `${resolutionRate}%`,
                      background: resolutionRate >= 70 ? '#22c55e' : resolutionRate >= 40 ? '#f59e0b' : '#ef4444',
                      borderRadius: 3,
                    }}
                  />
                </div>
                <p className="text-muted mt-2 mb-0" style={{ fontSize: 12 }}>
                  Percentage of messages resolved from your knowledge base
                </p>
              </div>
            </div>
          </div>
        )}

        <div className={resolutionRate !== null ? 'col-md-8' : 'col-12'}>
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-3">
                <HelpCircle size={15} color="#f59e0b" />
                <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Top Unresolved Queries</h6>
              </div>
              {topQueries.length === 0 ? (
                <p className="text-muted mb-0" style={{ fontSize: 13 }}>
                  No unresolved queries yet — your bot is handling everything!
                </p>
              ) : (
                topQueries.slice(0, 10).map((q, i) => (
                  <div key={i} className="query-bar-wrap">
                    <span style={{ fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {q.query}
                    </span>
                    <div className="query-bar-track" style={{ width: 120, flexShrink: 0 }}>
                      <div className="query-bar-fill" style={{ width: `${(q.count / maxCount) * 100}%` }} />
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--bs-secondary-color)', width: 28, textAlign: 'right', flexShrink: 0 }}>
                      {q.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Knowledge Sources Health + Lead Pipeline */}
      <div className="row g-3 mb-4">
        {/* Sources health */}
        <div className="col-md-4">
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-3">
                <BookOpen size={15} color="#0ea5e9" />
                <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Knowledge Sources</h6>
              </div>
              {sourcesLoading ? (
                <div>
                  {[1,2,3].map((i) => <div key={i} className="skeleton mb-2" style={{ height: 14 }} />)}
                </div>
              ) : sources.length === 0 ? (
                <p className="text-muted mb-0" style={{ fontSize: 13 }}>No sources added yet.</p>
              ) : (
                <>
                  <div className="mb-3">
                    {Object.entries(sourceCounts).map(([status, count]) => (
                      <div key={status} className="d-flex align-items-center justify-content-between mb-2">
                        <div className="d-flex align-items-center gap-2">
                          {SOURCE_STATUS_ICON[status] ?? <Clock size={13} color="#94a3b8" />}
                          <span style={{ fontSize: 13, textTransform: 'capitalize' }}>{status}</span>
                        </div>
                        <span
                          className="badge rounded-pill"
                          style={{ background: `${SOURCE_STATUS_COLOR[status] ?? '#94a3b8'}20`, color: SOURCE_STATUS_COLOR[status] ?? '#94a3b8', fontSize: 11, fontWeight: 600 }}
                        >
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2" style={{ borderTop: '1px solid var(--bs-border-color)' }}>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted" style={{ fontSize: 12 }}>Total sources</span>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{sources.length}</span>
                    </div>
                    <div className="d-flex justify-content-between mt-1">
                      <span className="text-muted" style={{ fontSize: 12 }}>Total chunks indexed</span>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{totalChunks.toLocaleString()}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Lead Pipeline */}
        <div className="col-md-4">
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Users size={15} color="#22c55e" />
                <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Lead Pipeline</h6>
              </div>
              {leadsLoading ? (
                <div>
                  {[1,2,3].map((i) => <div key={i} className="skeleton mb-3" style={{ height: 28 }} />)}
                </div>
              ) : leads.length === 0 ? (
                <p className="text-muted mb-0" style={{ fontSize: 13 }}>No leads captured yet.</p>
              ) : (
                <>
                  {LEAD_STAGES.map((stage) => (
                    <div key={stage.key} className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{stage.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{leadCounts[stage.key] ?? 0}</span>
                      </div>
                      <MiniBar value={leadCounts[stage.key] ?? 0} max={maxLeads} color={stage.color} />
                    </div>
                  ))}
                  <div className="pt-2" style={{ borderTop: '1px solid var(--bs-border-color)' }}>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted" style={{ fontSize: 12 }}>Total leads</span>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{leads.length}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bot Health */}
        <div className="col-md-4">
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Bot size={15} color="#6366f1" />
                <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Bot Health</h6>
              </div>
              {botsLoading ? (
                <div>
                  {[1,2,3].map((i) => (
                    <div key={i} className="d-flex align-items-center gap-2 mb-3">
                      <div className="skeleton rounded-circle" style={{ width: 28, height: 28, flexShrink: 0 }} />
                      <div className="skeleton flex-grow-1" style={{ height: 13 }} />
                    </div>
                  ))}
                </div>
              ) : bots.length === 0 ? (
                <p className="text-muted mb-0" style={{ fontSize: 13 }}>No bots created yet.</p>
              ) : (
                <>
                  <div className="mb-3">
                    {bots.slice(0, 5).map((bot) => (
                      <div key={bot.id} className="d-flex align-items-center gap-2 mb-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: 26, height: 26, background: bot.brand_color || '#6366f1', color: '#fff', fontSize: 11, fontWeight: 700 }}
                        >
                          {bot.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {bot.name}
                        </span>
                        {bot.is_active
                          ? <CheckCircle size={13} color="#22c55e" className="flex-shrink-0" />
                          : <XCircle size={13} color="#94a3b8" className="flex-shrink-0" />}
                      </div>
                    ))}
                  </div>
                  <div className="pt-2" style={{ borderTop: '1px solid var(--bs-border-color)' }}>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted" style={{ fontSize: 12 }}>Active bots</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#22c55e' }}>
                        {bots.filter((b) => b.is_active).length} / {bots.length}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
