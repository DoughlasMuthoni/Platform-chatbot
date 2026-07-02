import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Bot, Plus, Settings, CheckCircle, XCircle } from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'
import EmptyState from '../components/EmptyState'
import SkeletonRows from '../components/SkeletonRows'
import { useToast } from '../hooks/useToast'

interface BotItem {
  id: string
  name: string
  public_key: string
  brand_color: string
  is_active: boolean
  created_at: string
}

interface CreateBotForm {
  name: string
  brand_color: string
  welcome_message: string
  fallback_email: string
}

const DEFAULTS: CreateBotForm = {
  name: '',
  brand_color: '#6366f1',
  welcome_message: 'Hi! How can I help you today?',
  fallback_email: '',
}

export default function BotsPage() {
  const workspaceId = useWorkspaceId()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<CreateBotForm>(DEFAULTS)
  const [formError, setFormError] = useState('')

  const { data: bots = [], isLoading } = useQuery<BotItem[]>({
    queryKey: ['bots', workspaceId],
    queryFn: () => api.get(`/bots?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const createBot = useMutation({
    mutationFn: (data: CreateBotForm) =>
      api.post('/bots', { ...data, workspace_id: workspaceId }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bots', workspaceId] })
      setShowModal(false)
      setForm(DEFAULTS)
      setFormError('')
      toast('success', 'Bot created successfully')
    },
    onError: () => {
      setFormError('Failed to create bot. Please try again.')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setFormError('Bot name is required.'); return }
    createBot.mutate(form)
  }

  const openModal = () => { setShowModal(true); setForm(DEFAULTS); setFormError('') }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bots</h1>
          <p className="page-subtitle">Manage your AI chatbot configurations</p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={openModal}>
          <Plus size={15} /> New Bot
        </button>
      </div>

      <div className="admin-table-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Bot</th>
              <th>Status</th>
              <th>Public Key</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows cols={5} rows={3} />
            ) : bots.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <EmptyState
                    icon={<Bot size={24} color="#6366f1" />}
                    title="No bots yet"
                    description="Create your first bot to start answering visitor questions automatically."
                    action={
                      <button className="btn btn-primary btn-sm btn-icon" onClick={openModal}>
                        <Plus size={14} /> Create Bot
                      </button>
                    }
                  />
                </td>
              </tr>
            ) : (
              bots.map((bot) => (
                <tr key={bot.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <div
                        style={{
                          width: 28, height: 28, borderRadius: 7,
                          background: bot.brand_color, flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Bot size={14} color="#fff" />
                      </div>
                      <span className="fw-medium">{bot.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`d-inline-flex align-items-center gap-1 small fw-medium ${bot.is_active ? 'text-success' : 'text-secondary'}`}>
                      {bot.is_active
                        ? <><CheckCircle size={13} /> Active</>
                        : <><XCircle size={13} /> Inactive</>}
                    </span>
                  </td>
                  <td>
                    <code className="small text-muted">{bot.public_key.slice(0, 16)}…</code>
                  </td>
                  <td className="small text-muted">
                    {new Date(bot.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-secondary btn-icon"
                      onClick={() => navigate(`/bots/${bot.id}?workspace_id=${workspaceId}`)}
                    >
                      <Settings size={13} /> Settings
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box modal-box-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-box-header">
              <h5 className="modal-box-title">Create New Bot</h5>
              <button className="btn-close" onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-box-body">
                {formError && (
                  <div className="alert alert-danger py-2 mb-3" style={{ fontSize: 13 }}>{formError}</div>
                )}
                <div className="mb-3">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>
                    Bot Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Support Assistant"
                    autoFocus
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Welcome Message</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={form.welcome_message}
                    onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
                  />
                </div>
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label fw-medium" style={{ fontSize: 13 }}>Brand Color</label>
                    <div className="d-flex align-items-center gap-2">
                      <input
                        type="color"
                        className="form-control form-control-color"
                        style={{ width: 40, height: 38, padding: 3 }}
                        value={form.brand_color}
                        onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                      />
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={form.brand_color}
                        onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                        style={{ fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-medium" style={{ fontSize: 13 }}>Fallback Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.fallback_email}
                      onChange={(e) => setForm({ ...form, fallback_email: e.target.value })}
                      placeholder="support@example.com"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-box-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-icon" disabled={createBot.isPending}>
                  {createBot.isPending && <span className="spinner-border spinner-border-sm" />}
                  {createBot.isPending ? 'Creating…' : 'Create Bot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
