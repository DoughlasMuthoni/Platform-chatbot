import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

export default function AnalyticsPage() {
  const workspaceId = useWorkspaceId()
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => api.get(`/analytics/overview?workspace_id=${workspaceId}`).then(r => r.data),
    enabled: !!workspaceId,
  })

  if (isLoading) return <div>Loading…</div>

  const stats = [
    { label: 'Total Conversations', value: data?.total_conversations },
    { label: 'Total Messages', value: data?.total_messages },
    { label: 'Unresolved Queries', value: data?.unresolved_count },
    { label: 'Leads Captured', value: data?.lead_count },
  ]

  return (
    <div>
      <h4 className="mb-4">Analytics</h4>
      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div key={s.label} className="col-6 col-md-3">
            <div className="card text-center p-3">
              <div className="fs-2 fw-bold">{s.value ?? 0}</div>
              <div className="text-muted small">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {data?.top_queries?.length > 0 && (
        <div className="card p-3">
          <h6 className="mb-3">Top Unresolved Queries</h6>
          <ul className="list-group list-group-flush">
            {data.top_queries.map((q: any, i: number) => (
              <li key={i} className="list-group-item d-flex justify-content-between">
                <span>{q.query}</span>
                <span className="badge bg-secondary">{q.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
