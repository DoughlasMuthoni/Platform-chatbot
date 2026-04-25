import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

interface Lead {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  message: string | null
  status: string
  page_url: string | null
  created_at: string
}

const STATUS_OPTIONS = ['new', 'contacted', 'qualified', 'closed']
const STATUS_COLORS: Record<string, string> = {
  new: 'primary', contacted: 'info', qualified: 'success', closed: 'secondary',
}

function exportCsv(leads: Lead[]) {
  const headers = ['Name', 'Email', 'Phone', 'Message', 'Status', 'Page URL', 'Date']
  const rows = leads.map((l) => [
    l.name ?? '',
    l.email ?? '',
    l.phone ?? '',
    (l.message ?? '').replace(/"/g, '""'),
    l.status,
    l.page_url ?? '',
    new Date(l.created_at).toISOString(),
  ])
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function LeadsPage() {
  const workspaceId = useWorkspaceId()
  const queryClient = useQueryClient()

  const { data: leads = [], isLoading } = useQuery<Lead[]>({
    queryKey: ['leads', workspaceId],
    queryFn: () => api.get(`/leads?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/leads/${id}/status?workspace_id=${workspaceId}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', workspaceId] }),
  })

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Leads</h4>
        {leads.length > 0 && (
          <button className="btn btn-outline-secondary btn-sm" onClick={() => exportCsv(leads)}>
            Export CSV
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-5">Loading…</div>
      ) : leads.length === 0 ? (
        <div className="card p-5 text-center text-muted">
          <div className="fs-1 mb-3">📋</div>
          <p>No leads yet. When visitors request follow-up, they appear here.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr><th>Name</th><th>Email</th><th>Phone</th><th>Message</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="fw-medium">{l.name || '—'}</td>
                  <td>{l.email ? <a href={`mailto:${l.email}`}>{l.email}</a> : '—'}</td>
                  <td>{l.phone || '—'}</td>
                  <td className="small text-muted" style={{ maxWidth: 200 }}>
                    <span title={l.message ?? ''}>{(l.message ?? '').slice(0, 60)}{(l.message?.length ?? 0) > 60 ? '…' : ''}</span>
                  </td>
                  <td>
                    <select
                      className={`form-select form-select-sm border-0 badge bg-${STATUS_COLORS[l.status] ?? 'secondary'} text-white`}
                      style={{ width: 110 }}
                      value={l.status}
                      onChange={(e) => updateStatus.mutate({ id: l.id, status: e.target.value })}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="small text-muted">{new Date(l.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
