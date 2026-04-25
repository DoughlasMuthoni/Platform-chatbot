import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'

type Tab = 'general' | 'appearance' | 'domains' | 'install'

interface Bot {
  id: string
  name: string
  public_key: string
  brand_color: string
  welcome_message: string
  fallback_email: string
  fallback_phone: string
  fallback_whatsapp: string
  model_name: string
  is_active: boolean
  position: string
  theme: string
  domains: Domain[]
}

interface Domain {
  id: string
  domain: string
}

export default function BotSettingsPage() {
  const { botId } = useParams<{ botId: string }>()
  const [params] = useSearchParams()
  const workspaceId = params.get('workspace_id') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('general')
  const [form, setForm] = useState<Partial<Bot>>({})
  const [saved, setSaved] = useState(false)
  const [newDomain, setNewDomain] = useState('')
  const [domainError, setDomainError] = useState('')

  const { data: bot, isLoading } = useQuery<Bot>({
    queryKey: ['bot', botId],
    queryFn: () => api.get(`/bots/${botId}?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!botId && !!workspaceId,
  })

  useEffect(() => {
    if (bot) setForm(bot)
  }, [bot])

  const updateBot = useMutation({
    mutationFn: (data: Partial<Bot>) =>
      api.put(`/bots/${botId}?workspace_id=${workspaceId}`, data).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bot', botId] })
      queryClient.invalidateQueries({ queryKey: ['bots'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
  })

  const addDomain = useMutation({
    mutationFn: () =>
      api.post(`/bots/${botId}/domains?workspace_id=${workspaceId}`, { domain: newDomain }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bot', botId] })
      setNewDomain('')
      setDomainError('')
    },
    onError: () => setDomainError('Failed to add domain.'),
  })

  const removeDomain = useMutation({
    mutationFn: (domainId: string) =>
      api.delete(`/bots/${botId}/domains/${domainId}?workspace_id=${workspaceId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bot', botId] }),
  })

  if (isLoading) return <div className="text-center py-5">Loading…</div>
  if (!bot) return <div className="alert alert-danger">Bot not found.</div>

  const embedCode = `<script src="${window.location.origin.replace('3000', '8000')}/static/widget.js" data-bot="${bot.public_key}"></script>`

  const tabBtn = (t: Tab, label: string) => (
    <button
      key={t}
      className={`nav-link ${tab === t ? 'active' : ''}`}
      onClick={() => setTab(t)}
    >
      {label}
    </button>
  )

  return (
    <div>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => navigate('/bots')}>← Back</button>
        <h4 className="mb-0">{bot.name}</h4>
        <span className={`badge ${bot.is_active ? 'bg-success' : 'bg-secondary'}`}>
          {bot.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>

      <ul className="nav nav-tabs mb-4">
        {(['general', 'appearance', 'domains', 'install'] as Tab[]).map((t) =>
          tabBtn(t, t.charAt(0).toUpperCase() + t.slice(1))
        )}
      </ul>

      {tab === 'general' && (
        <div className="card p-4" style={{ maxWidth: 600 }}>
          <div className="mb-3">
            <label className="form-label">Bot Name</label>
            <input
              className="form-control"
              value={form.name ?? ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Welcome Message</label>
            <textarea
              className="form-control"
              rows={3}
              value={form.welcome_message ?? ''}
              onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Fallback Email</label>
            <input
              className="form-control"
              type="email"
              value={form.fallback_email ?? ''}
              onChange={(e) => setForm({ ...form, fallback_email: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Fallback Phone</label>
            <input
              className="form-control"
              value={form.fallback_phone ?? ''}
              onChange={(e) => setForm({ ...form, fallback_phone: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Fallback WhatsApp</label>
            <input
              className="form-control"
              value={form.fallback_whatsapp ?? ''}
              onChange={(e) => setForm({ ...form, fallback_whatsapp: e.target.value })}
            />
          </div>
          <div className="d-flex align-items-center gap-3">
            <button
              className="btn btn-primary"
              onClick={() => updateBot.mutate(form)}
              disabled={updateBot.isPending}
            >
              {updateBot.isPending ? 'Saving…' : 'Save Changes'}
            </button>
            {saved && <span className="text-success small">Saved!</span>}
          </div>
        </div>
      )}

      {tab === 'appearance' && (
        <div className="card p-4" style={{ maxWidth: 600 }}>
          <div className="mb-3">
            <label className="form-label">Brand Color</label>
            <div className="d-flex align-items-center gap-3">
              <input
                type="color"
                className="form-control form-control-color"
                value={form.brand_color ?? '#6366f1'}
                onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
              />
              <input
                type="text"
                className="form-control"
                style={{ maxWidth: 120 }}
                value={form.brand_color ?? '#6366f1'}
                onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
              />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label">Position</label>
            <select
              className="form-select"
              value={form.position ?? 'bottom-right'}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
            >
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label">Theme</label>
            <select
              className="form-select"
              value={form.theme ?? 'light'}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div className="d-flex align-items-center gap-3">
            <button
              className="btn btn-primary"
              onClick={() => updateBot.mutate(form)}
              disabled={updateBot.isPending}
            >
              {updateBot.isPending ? 'Saving…' : 'Save Changes'}
            </button>
            {saved && <span className="text-success small">Saved!</span>}
          </div>
        </div>
      )}

      {tab === 'domains' && (
        <div style={{ maxWidth: 600 }}>
          <div className="card p-4 mb-3">
            <h6 className="mb-3">Allowed Domains</h6>
            <p className="text-muted small mb-3">
              Only these domains can embed this bot. Use <code>*.example.com</code> for subdomains.
            </p>
            {bot.domains.length === 0 ? (
              <div className="alert alert-warning py-2">No domains configured. The widget will be blocked on all sites.</div>
            ) : (
              <ul className="list-group mb-3">
                {bot.domains.map((d) => (
                  <li key={d.id} className="list-group-item d-flex justify-content-between align-items-center">
                    <code>{d.domain}</code>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeDomain.mutate(d.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="d-flex gap-2">
              <input
                type="text"
                className="form-control"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addDomain.mutate()}
              />
              <button
                className="btn btn-outline-primary"
                onClick={() => addDomain.mutate()}
                disabled={!newDomain.trim() || addDomain.isPending}
              >
                Add
              </button>
            </div>
            {domainError && <div className="text-danger small mt-2">{domainError}</div>}
          </div>
        </div>
      )}

      {tab === 'install' && (
        <div style={{ maxWidth: 700 }}>
          <div className="card p-4">
            <h6 className="mb-3">Install Code</h6>
            <p className="text-muted small mb-3">
              Paste this snippet just before the <code>&lt;/body&gt;</code> tag on your website.
            </p>
            <div className="card bg-dark mb-3">
              <div className="card-body">
                <pre className="text-success mb-0" style={{ fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {embedCode}
                </pre>
              </div>
            </div>
            <button
              className="btn btn-outline-secondary"
              onClick={() => navigator.clipboard.writeText(embedCode)}
            >
              Copy to Clipboard
            </button>
          </div>

          <div className="card p-4 mt-3">
            <h6 className="mb-3">Bot Public Key</h6>
            <div className="d-flex align-items-center gap-2">
              <code className="flex-grow-1 p-2 bg-light rounded border">{bot.public_key}</code>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => navigator.clipboard.writeText(bot.public_key)}
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
