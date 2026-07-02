import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Users, Download, ExternalLink, MessageSquare, Copy, Check } from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'
import EmptyState from '../components/EmptyState'
import SkeletonRows from '../components/SkeletonRows'
import { useToast } from '../hooks/useToast'

interface Lead {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  message: string | null
  status: string
  page_url: string | null
  conversation_id: string | null
  created_at: string
}

const STATUS_OPTIONS = ['new', 'contacted', 'closed']

const STATUS_STYLE: Record<string, { cls: string; dot: string }> = {
  new:       { cls: 'bg-primary bg-opacity-10 text-primary',   dot: '#6366f1' },
  contacted: { cls: 'bg-info bg-opacity-10 text-info',         dot: '#0ea5e9' },
  closed:    { cls: 'bg-secondary bg-opacity-10 text-secondary', dot: '#64748b' },
}

function exportCsv(leads: Lead[]) {
  const headers = ['Name', 'Email', 'Phone', 'Message', 'Status', 'Page URL', 'Date']
  const rows = leads.map((l) => [
    l.name ?? '', l.email ?? '', l.phone ?? '',
    (l.message ?? '').replace(/"/g, '""'),
    l.status, l.page_url ?? '',
    new Date(l.created_at).toISOString(),
  ])
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
  URL.revokeObjectURL(url)
}

function formatLeadText(l: Lead): string {
  const lines: string[] = []
  if (l.name)     lines.push(`Name:    ${l.name}`)
  if (l.email)    lines.push(`Email:   ${l.email}`)
  if (l.phone)    lines.push(`Phone:   ${l.phone}`)
  if (l.message)  lines.push(`Message: ${l.message}`)
  if (l.page_url) lines.push(`Page:    ${l.page_url}`)
  lines.push(`Status:  ${l.status}`)
  lines.push(`Date:    ${new Date(l.created_at).toLocaleString()}`)
  return lines.join('\n')
}

export default function LeadsPage() {
  const workspaceId = useWorkspaceId()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copyLead = (l: Lead) => {
    navigator.clipboard.writeText(formatLeadText(l))
    setCopiedId(l.id)
    toast('success', 'Lead details copied to clipboard')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const { data: leads = [], isLoading } = useQuery<Lead[]>({
    queryKey: ['leads', workspaceId],
    queryFn: () => api.get(`/leads?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/leads/${id}/status?workspace_id=${workspaceId}&status=${status}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads', workspaceId] }),
    onError: () => toast('error', 'Failed to update status'),
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">Visitors who requested follow-up</p>
        </div>
        {leads.length > 0 && (
          <button className="btn btn-outline-secondary btn-sm btn-icon" onClick={() => exportCsv(leads)}>
            <Download size={13} /> Export CSV
          </button>
        )}
      </div>

      <div className="admin-table-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contact</th>
              <th>Message</th>
              <th>Page</th>
              <th>Status</th>
              <th>Date</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows cols={8} rows={4} />
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState
                    icon={<Users size={24} color="#6366f1" />}
                    title="No leads yet"
                    description="When visitors request follow-up through your bot, they'll appear here."
                  />
                </td>
              </tr>
            ) : (
              leads.map((l) => {
                const style = STATUS_STYLE[l.status] ?? STATUS_STYLE.closed
                return (
                  <tr
                    key={l.id}
                    className={l.conversation_id ? 'clickable-row' : ''}
                    onClick={() => {
                      if (l.conversation_id)
                        navigate(`/conversations/${l.conversation_id}?workspace_id=${workspaceId}`)
                    }}
                  >
                    <td className="fw-medium">{l.name || '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ fontSize: 13 }}>
                        {l.email ? <a href={`mailto:${l.email}`} className="d-block">{l.email}</a> : null}
                        {l.phone ? <span className="text-muted">{l.phone}</span> : null}
                        {!l.email && !l.phone ? '—' : null}
                      </div>
                    </td>
                    <td>
                      {l.message ? (
                        <span className="text-muted" style={{ fontSize: 13 }} title={l.message}>
                          {l.message.slice(0, 55)}{l.message.length > 55 ? '…' : ''}
                        </span>
                      ) : '—'}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {l.page_url ? (
                        <a
                          href={l.page_url}
                          target="_blank"
                          rel="noreferrer"
                          className="d-inline-flex align-items-center gap-1 small text-muted"
                        >
                          {(() => { try { return new URL(l.page_url).pathname || '/' } catch { return l.page_url } })()}
                          <ExternalLink size={11} />
                        </a>
                      ) : '—'}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        className={`form-select form-select-sm border-0 fw-medium ${style.cls}`}
                        style={{ width: 110, fontSize: 12, borderRadius: 20, cursor: 'pointer' }}
                        value={l.status}
                        onChange={(e) => updateStatus.mutate({ id: l.id, status: e.target.value })}
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                        ))}
                      </select>
                    </td>
                    <td className="small text-muted">
                      {new Date(l.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </td>
                    <td>
                      {l.conversation_id ? (
                        <span className="d-inline-flex align-items-center gap-1 small text-primary">
                          <MessageSquare size={12} /> View chat
                        </span>
                      ) : null}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-sm btn-outline-secondary btn-icon"
                        onClick={() => copyLead(l)}
                        title="Copy lead details"
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        {copiedId === l.id
                          ? <><Check size={12} /> Copied</>
                          : <><Copy size={12} /> Copy</>}
                      </button>
                    </td>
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
