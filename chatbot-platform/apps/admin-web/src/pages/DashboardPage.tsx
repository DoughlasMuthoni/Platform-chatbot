import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useAuthStore } from '../lib/auth'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

export default function DashboardPage() {
  const { user } = useAuthStore()
  const workspaceId = useWorkspaceId()

  const { data: analytics } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => api.get(`/analytics/overview?workspace_id=${workspaceId}`).then(r => r.data),
    enabled: !!workspaceId,
  })

  const stats = [
    { label: 'Conversations', value: analytics?.total_conversations ?? '—' },
    { label: 'Messages', value: analytics?.total_messages ?? '—' },
    { label: 'Unresolved', value: analytics?.unresolved_count ?? '—' },
    { label: 'Leads', value: analytics?.lead_count ?? '—' },
  ]

  return (
    <div>
      <h4 className="mb-4">Dashboard</h4>
      <div className="row g-3">
        {stats.map((s) => (
          <div key={s.label} className="col-6 col-md-3">
            <div className="card text-center p-3">
              <div className="fs-2 fw-bold">{s.value}</div>
              <div className="text-muted small">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
