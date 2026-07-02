import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  MessageSquare, Mail, HelpCircle, Users,
  Bot, BookOpen, ArrowRight, Settings,
  CheckCircle, XCircle, Plus, Zap,
} from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

interface StatCardProps {
  label: string
  value: number | string
  icon: React.ReactNode
  color: string
  bg: string
}

interface BotItem {
  id: string
  name: string
  public_key: string
  brand_color: string | null
  is_active: boolean
  created_at: string
}

function StatCard({ label, value, icon, color, bg }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-icon" style={{ background: bg }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="stat-card-value">{value}</div>
      <p className="stat-card-label">{label}</p>
    </div>
  )
}

const QUICK_ACTIONS = [
  {
    label: 'Create Bot',
    description: 'Set up a new chatbot',
    icon: <Plus size={20} />,
    color: '#6366f1',
    bg: 'rgba(99,102,241,0.12)',
    path: '/bots',
  },
  {
    label: 'Add Knowledge',
    description: 'Upload content or FAQs',
    icon: <BookOpen size={20} />,
    color: '#0ea5e9',
    bg: 'rgba(14,165,233,0.12)',
    path: '/sources',
  },
  {
    label: 'View Conversations',
    description: 'Browse chat history',
    icon: <MessageSquare size={20} />,
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.12)',
    path: '/conversations',
  },
  {
    label: 'View Leads',
    description: 'Follow-up contacts',
    icon: <Users size={20} />,
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.12)',
    path: '/leads',
  },
]

export default function DashboardPage() {
  const workspaceId = useWorkspaceId()
  const navigate = useNavigate()

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => api.get(`/analytics/overview?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const { data: bots = [], isLoading: botsLoading } = useQuery<BotItem[]>({
    queryKey: ['bots', workspaceId],
    queryFn: () => api.get(`/bots?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const stats: StatCardProps[] = [
    {
      label: 'Total Conversations',
      value: isLoading ? '—' : (analytics?.total_conversations ?? 0),
      icon: <MessageSquare size={18} />,
      color: '#6366f1',
      bg: 'rgba(99,102,241,0.12)',
    },
    {
      label: 'Total Messages',
      value: isLoading ? '—' : (analytics?.total_messages ?? 0),
      icon: <Mail size={18} />,
      color: '#0ea5e9',
      bg: 'rgba(14,165,233,0.12)',
    },
    {
      label: 'Unresolved Queries',
      value: isLoading ? '—' : (analytics?.unresolved_count ?? 0),
      icon: <HelpCircle size={18} />,
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.12)',
    },
    {
      label: 'Leads Captured',
      value: isLoading ? '—' : (analytics?.lead_count ?? 0),
      icon: <Users size={18} />,
      color: '#22c55e',
      bg: 'rgba(34,197,94,0.12)',
    },
  ]

  const topQueries: Array<{ query: string; count: number }> = analytics?.top_queries ?? []
  const maxCount = topQueries.length ? Math.max(...topQueries.map((q) => q.count)) : 1

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your chatbot activity</p>
        </div>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div key={s.label} className="col-6 col-lg-3">
            <StatCard {...s} />
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-4">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Zap size={15} color="#6366f1" />
          <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Quick Actions</h6>
        </div>
        <div className="row g-3">
          {QUICK_ACTIONS.map((a) => (
            <div key={a.label} className="col-6 col-md-3">
              <button
                className="w-100 text-start border rounded p-3 bg-white"
                style={{
                  cursor: 'pointer',
                  borderRadius: 'var(--card-radius)',
                  boxShadow: 'var(--card-shadow)',
                  transition: 'box-shadow 0.15s, transform 0.1s',
                  border: '1px solid var(--bs-border-color)',
                }}
                onClick={() => navigate(a.path)}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(99,102,241,0.15)'
                  ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = 'var(--card-shadow)'
                  ;(e.currentTarget as HTMLElement).style.transform = ''
                }}
              >
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded mb-2"
                  style={{ width: 38, height: 38, background: a.bg, color: a.color }}
                >
                  {a.icon}
                </div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{a.label}</div>
                <div className="text-muted" style={{ fontSize: 12 }}>{a.description}</div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Your Bots + Top Queries side by side */}
      <div className="row g-3 mb-4">
        {/* Your Bots */}
        <div className="col-md-6">
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center gap-2">
                  <Bot size={15} color="#6366f1" />
                  <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Your Bots</h6>
                </div>
                <button
                  className="btn btn-sm btn-outline-secondary btn-icon"
                  onClick={() => navigate('/bots')}
                  style={{ fontSize: 12 }}
                >
                  Manage <ArrowRight size={11} />
                </button>
              </div>

              {botsLoading ? (
                <div>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="d-flex align-items-center gap-3 py-2 border-bottom">
                      <div className="skeleton rounded-circle" style={{ width: 32, height: 32, flexShrink: 0 }} />
                      <div className="flex-grow-1">
                        <div className="skeleton mb-1" style={{ width: '60%', height: 13 }} />
                        <div className="skeleton" style={{ width: '40%', height: 11 }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : bots.length === 0 ? (
                <div className="text-center py-4">
                  <Bot size={28} color="#cbd5e1" className="mb-2" />
                  <p className="text-muted mb-2" style={{ fontSize: 13 }}>No bots yet</p>
                  <button className="btn btn-sm btn-primary" onClick={() => navigate('/bots')}>
                    <Plus size={13} /> Create your first bot
                  </button>
                </div>
              ) : (
                <div>
                  {bots.slice(0, 6).map((bot, i) => (
                    <div
                      key={bot.id}
                      className="d-flex align-items-center gap-3 py-2 clickable-row"
                      style={{ borderBottom: i < bots.length - 1 ? '1px solid var(--bs-border-color)' : 'none', borderRadius: 6 }}
                      onClick={() => navigate(`/bots/${bot.id}/settings?workspace_id=${workspaceId}`)}
                    >
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 32, height: 32, background: bot.brand_color || '#6366f1', color: '#fff', fontSize: 13, fontWeight: 700 }}
                      >
                        {bot.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {bot.name}
                        </div>
                        <div className="text-muted" style={{ fontSize: 11 }}>
                          Created {new Date(bot.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        {bot.is_active
                          ? <CheckCircle size={14} color="#22c55e" />
                          : <XCircle size={14} color="#94a3b8" />}
                        <span style={{ fontSize: 11, color: bot.is_active ? '#22c55e' : '#94a3b8' }}>
                          {bot.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <Settings size={13} color="#94a3b8" className="flex-shrink-0" />
                    </div>
                  ))}
                  {bots.length > 6 && (
                    <button
                      className="btn btn-link btn-sm p-0 mt-2"
                      style={{ fontSize: 12, color: '#6366f1' }}
                      onClick={() => navigate('/bots')}
                    >
                      View all {bots.length} bots →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top Unresolved Queries */}
        <div className="col-md-6">
          <div className="card border h-100" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}>
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-3">
                <HelpCircle size={15} color="#f59e0b" />
                <h6 className="mb-0" style={{ fontWeight: 700, fontSize: 14 }}>Top Unresolved Queries</h6>
              </div>
              {isLoading ? (
                <div>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="query-bar-wrap">
                      <div className="skeleton flex-grow-1" style={{ height: 13 }} />
                      <div className="skeleton" style={{ width: 80, height: 8 }} />
                    </div>
                  ))}
                </div>
              ) : topQueries.length === 0 ? (
                <div className="text-center py-4">
                  <CheckCircle size={28} color="#22c55e" className="mb-2" />
                  <p className="text-muted mb-0" style={{ fontSize: 13 }}>
                    Your bot is handling everything!
                  </p>
                </div>
              ) : (
                topQueries.slice(0, 8).map((q, i) => (
                  <div key={i} className="query-bar-wrap">
                    <span style={{ fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {q.query}
                    </span>
                    <div className="query-bar-track" style={{ width: 100, flexShrink: 0 }}>
                      <div className="query-bar-fill" style={{ width: `${(q.count / maxCount) * 100}%` }} />
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--bs-secondary-color)', width: 24, textAlign: 'right', flexShrink: 0 }}>
                      {q.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
