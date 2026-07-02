import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Copy, Check, Trash2, Plus, Globe, Palette, Settings, Code } from 'lucide-react'
import api from '../lib/api'
import { useToast } from '../hooks/useToast'

type Tab = 'general' | 'appearance' | 'domains' | 'install'

interface Bot {
  id: string; name: string; public_key: string; brand_color: string
  welcome_message: string; fallback_email: string; fallback_phone: string
  fallback_whatsapp: string; model_name: string; is_active: boolean
  position: string; theme: string; domains: Domain[]
}
interface Domain { id: string; domain: string; is_active: boolean }

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: 'general',    label: 'General',    icon: <Settings size={14} /> },
  { key: 'appearance', label: 'Appearance', icon: <Palette size={14} /> },
  { key: 'domains',    label: 'Domains',    icon: <Globe size={14} /> },
  { key: 'install',    label: 'Install',    icon: <Code size={14} /> },
]

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button className="btn btn-sm btn-outline-secondary btn-icon" onClick={copy}>
      {copied ? <><Check size={13} /> Copied!</> : <><Copy size={13} /> {label}</>}
    </button>
  )
}

/* ── Live Widget Preview ── */
interface PreviewProps {
  color: string
  theme: string
  position: string
  botName: string
  welcomeMessage: string
}

function WidgetPreview({ color, theme, position, botName, welcomeMessage }: PreviewProps) {
  const dark = theme === 'dark'
  const left = position === 'bottom-left'

  const panelBg     = dark ? '#1e293b' : '#ffffff'
  const panelBorder = dark ? '#334155' : '#e2e8f0'
  const textColor   = dark ? '#f1f5f9' : '#1e293b'
  const mutedColor  = dark ? '#94a3b8' : '#64748b'
  const inputBg     = dark ? '#0f172a' : '#f8fafc'
  const lineBg      = dark ? '#334155' : '#e2e8f0'
  const pageBg      = dark ? '#0f172a' : '#f1f5f9'
  const bubbleBg    = dark ? '#334155' : '#f1f5f9'

  return (
    <div>
      <p className="text-muted mb-2" style={{ fontSize: 12, fontWeight: 500 }}>Live Preview</p>
      <div style={{
        background: pageBg,
        borderRadius: 12,
        padding: '14px 14px 14px 14px',
        height: 420,
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid var(--bs-border-color)',
      }}>
        {/* Mock browser bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 14 }}>
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#ef4444', flexShrink: 0 }} />
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }} />
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#22c55e', flexShrink: 0 }} />
          <div style={{ flex: 1, height: 18, borderRadius: 4, background: lineBg, marginLeft: 8 }} />
        </div>

        {/* Mock page lines */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, paddingRight: 20 }}>
          {[80, 55, 70, 45, 60].map((w, i) => (
            <div key={i} style={{ height: 7, borderRadius: 3, background: lineBg, width: `${w}%` }} />
          ))}
        </div>

        {/* Widget — positioned in bottom corner */}
        <div style={{
          position: 'absolute',
          bottom: 14,
          [left ? 'left' : 'right']: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: left ? 'flex-start' : 'flex-end',
          gap: 8,
        }}>
          {/* Chat panel */}
          <div style={{
            width: 210,
            background: panelBg,
            borderRadius: 12,
            border: `1px solid ${panelBorder}`,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            overflow: 'hidden',
          }}>
            {/* Header */}
            <div style={{ background: color, padding: '9px 12px' }}>
              <div style={{ fontWeight: 700, fontSize: 12, color: '#fff' }}>
                {botName || 'Assistant'}
              </div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.8)' }}>● Online</div>
            </div>

            {/* Messages */}
            <div style={{ padding: '10px 10px 8px', display: 'flex', flexDirection: 'column', gap: 7 }}>
              {/* Bot welcome */}
              <div style={{
                background: bubbleBg,
                borderRadius: '10px 10px 10px 2px',
                padding: '7px 10px',
                fontSize: 11,
                color: textColor,
                lineHeight: 1.4,
                maxWidth: '85%',
              }}>
                {(welcomeMessage || 'Hi! How can I help you today?').slice(0, 60)}
                {(welcomeMessage || '').length > 60 ? '…' : ''}
              </div>

              {/* User bubble */}
              <div style={{
                background: color,
                borderRadius: '10px 10px 2px 10px',
                padding: '7px 10px',
                fontSize: 11,
                color: '#fff',
                lineHeight: 1.4,
                maxWidth: '70%',
                alignSelf: 'flex-end',
              }}>
                Hello there!
              </div>
            </div>

            {/* Input bar */}
            <div style={{
              padding: '7px 10px',
              borderTop: `1px solid ${panelBorder}`,
              background: inputBg,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <div style={{
                flex: 1, height: 22, borderRadius: 11,
                background: lineBg,
                fontSize: 10, color: mutedColor,
                display: 'flex', alignItems: 'center', paddingLeft: 10,
              }}>
                Type a message…
              </div>
              <div style={{
                width: 22, height: 22, borderRadius: '50%',
                background: color, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                  <path d="M22 2L11 13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                  <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Launcher bubble */}
          <div style={{
            width: 42, height: 42, borderRadius: '50%',
            background: color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 4px 14px ${color}55`,
            alignSelf: left ? 'flex-start' : 'flex-end',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Position label */}
        <div style={{
          position: 'absolute', top: 10, right: 10,
          fontSize: 10, color: mutedColor,
          background: lineBg, borderRadius: 4,
          padding: '2px 6px',
        }}>
          {left ? 'bottom-left' : 'bottom-right'}
        </div>
      </div>
    </div>
  )
}

/* ── Main page ── */
export default function BotSettingsPage() {
  const { botId } = useParams<{ botId: string }>()
  const [params] = useSearchParams()
  const workspaceId = params.get('workspace_id') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()

  const [tab, setTab] = useState<Tab>('general')
  const [form, setForm] = useState<Partial<Bot>>({})
  const [newDomain, setNewDomain] = useState('')

  const { data: bot, isLoading } = useQuery<Bot>({
    queryKey: ['bot', botId],
    queryFn: () => api.get(`/bots/${botId}?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!botId && !!workspaceId,
  })

  useEffect(() => { if (bot) setForm(bot) }, [bot])

  const updateBot = useMutation({
    mutationFn: (data: Partial<Bot>) =>
      api.put(`/bots/${botId}?workspace_id=${workspaceId}`, data).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bot', botId] })
      queryClient.invalidateQueries({ queryKey: ['bots'] })
      toast('success', 'Changes saved')
    },
    onError: (err: any) => toast('error', err?.response?.data?.detail ?? 'Save failed'),
  })

  const addDomain = useMutation({
    mutationFn: () =>
      api.post(`/bots/${botId}/domains?workspace_id=${workspaceId}`, { domain: newDomain }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bot', botId] })
      setNewDomain('')
      toast('success', `Domain ${newDomain} added`)
    },
    onError: () => toast('error', 'Failed to add domain'),
  })

  const removeDomain = useMutation({
    mutationFn: (domainId: string) =>
      api.delete(`/bots/${botId}/domains/${domainId}?workspace_id=${workspaceId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bot', botId] })
      toast('info', 'Domain removed')
    },
    onError: () => toast('error', 'Failed to remove domain'),
  })

  if (isLoading) {
    return (
      <div>
        <div className="d-flex align-items-center gap-3 mb-4">
          <div className="skeleton" style={{ width: 70, height: 30 }} />
          <div className="skeleton" style={{ width: 180, height: 24 }} />
        </div>
        <div className="skeleton" style={{ width: '100%', height: 400, borderRadius: 10 }} />
      </div>
    )
  }
  if (!bot) return <div className="alert alert-danger">Bot not found.</div>

  const apiBase = window.location.origin.includes('localhost')
    ? 'http://localhost:8000'
    : window.location.origin
  const embedCode = `<script src="${apiBase}/static/widget.js" data-bot="${bot.public_key}"></script>`

  const f = (key: keyof Bot) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm({ ...form, [key]: e.target.value })

  const cardStyle = { borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }

  return (
    <div>
      {/* Page header */}
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-sm btn-outline-secondary btn-icon" onClick={() => navigate('/bots')}>
          <ArrowLeft size={13} /> Back
        </button>
        <div className="flex-grow-1">
          <div className="d-flex align-items-center gap-2">
            <h5 className="mb-0 fw-bold">{bot.name}</h5>
            <span
              className={`badge fw-medium ${bot.is_active ? 'bg-success bg-opacity-10 text-success' : 'bg-secondary bg-opacity-10 text-secondary'}`}
              style={{ fontSize: 11 }}
            >
              {bot.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="text-muted" style={{ fontSize: 12 }}>
            Key: <code>{bot.public_key.slice(0, 16)}…</code>
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <ul className="nav mb-4" style={{ borderBottom: '1px solid var(--bs-border-color)', gap: 4 }}>
        {TABS.map(({ key, label, icon }) => (
          <li key={key} className="nav-item">
            <button
              className="nav-link btn-icon d-flex align-items-center gap-1 px-3 py-2"
              style={{
                fontSize: 13,
                borderBottom: tab === key ? '2px solid var(--brand)' : '2px solid transparent',
                borderRadius: 0,
                color: tab === key ? 'var(--brand)' : 'var(--bs-secondary-color)',
                fontWeight: tab === key ? 600 : 400,
                transition: 'color 0.12s',
              }}
              onClick={() => setTab(key)}
            >
              {icon} {label}
            </button>
          </li>
        ))}
      </ul>

      {/* General tab */}
      {tab === 'general' && (
        <div style={{ maxWidth: 640 }}>
          <div className="card border" style={cardStyle}>
            <div className="card-body p-4">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Bot Name</label>
                  <input className="form-control" value={form.name ?? ''} onChange={f('name')} />
                </div>
                <div className="col-12">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Welcome Message</label>
                  <textarea className="form-control" rows={3} value={form.welcome_message ?? ''} onChange={f('welcome_message')} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Fallback Email</label>
                  <input className="form-control" type="email" value={form.fallback_email ?? ''} onChange={f('fallback_email')} placeholder="support@example.com" />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Fallback Phone</label>
                  <input className="form-control" value={form.fallback_phone ?? ''} onChange={f('fallback_phone')} placeholder="+1 555 000 0000" />
                </div>
                <div className="col-12">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Fallback WhatsApp</label>
                  <input className="form-control" value={form.fallback_whatsapp ?? ''} onChange={f('fallback_whatsapp')} placeholder="+1 555 000 0000" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-top">
                <button className="btn btn-primary btn-icon" onClick={() => updateBot.mutate(form)} disabled={updateBot.isPending}>
                  {updateBot.isPending && <span className="spinner-border spinner-border-sm" />}
                  {updateBot.isPending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Appearance tab — two-column with live preview */}
      {tab === 'appearance' && (
        <div className="row g-4" style={{ maxWidth: 940 }}>
          {/* Settings form */}
          <div className="col-md-5">
            <div className="card border h-100" style={cardStyle}>
              <div className="card-body p-4">
                <div className="mb-4">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Brand Color</label>
                  <div className="d-flex align-items-center gap-3">
                    <input
                      type="color"
                      className="form-control form-control-color border"
                      style={{ width: 48, height: 40, padding: 4, borderRadius: 8, cursor: 'pointer' }}
                      value={form.brand_color ?? '#6366f1'}
                      onChange={f('brand_color')}
                    />
                    <input
                      type="text"
                      className="form-control"
                      style={{ maxWidth: 120, fontFamily: 'monospace' }}
                      value={form.brand_color ?? '#6366f1'}
                      onChange={f('brand_color')}
                    />
                    <div
                      style={{
                        width: 38, height: 38, borderRadius: 8,
                        background: form.brand_color ?? '#6366f1',
                        border: '1px solid var(--bs-border-color)',
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Widget Position</label>
                  <select className="form-select" value={form.position ?? 'bottom-right'} onChange={f('position')}>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>

                <div className="mb-2">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>Widget Theme</label>
                  <div className="d-flex gap-2">
                    {(['light', 'dark'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setForm({ ...form, theme: t })}
                        style={{
                          flex: 1, padding: '8px 0', borderRadius: 8, cursor: 'pointer',
                          border: `2px solid ${(form.theme ?? 'light') === t ? 'var(--brand)' : 'var(--bs-border-color)'}`,
                          background: t === 'dark' ? '#1e293b' : '#ffffff',
                          color: t === 'dark' ? '#f1f5f9' : '#1e293b',
                          fontWeight: (form.theme ?? 'light') === t ? 700 : 400,
                          fontSize: 13,
                          transition: 'border-color 0.12s',
                        }}
                      >
                        {t === 'light' ? '☀️ Light' : '🌙 Dark'}
                      </button>
                    ))}
                  </div>
                  <div className="form-text mt-2">Theme applies on the next visitor page load.</div>
                </div>

                <div className="mt-4 pt-3 border-top">
                  <button className="btn btn-primary btn-icon" onClick={() => updateBot.mutate(form)} disabled={updateBot.isPending}>
                    {updateBot.isPending && <span className="spinner-border spinner-border-sm" />}
                    {updateBot.isPending ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live preview */}
          <div className="col-md-7">
            <WidgetPreview
              color={form.brand_color ?? bot.brand_color ?? '#6366f1'}
              theme={form.theme ?? bot.theme ?? 'light'}
              position={form.position ?? bot.position ?? 'bottom-right'}
              botName={form.name ?? bot.name ?? ''}
              welcomeMessage={form.welcome_message ?? bot.welcome_message ?? ''}
            />
          </div>
        </div>
      )}

      {/* Domains tab */}
      {tab === 'domains' && (
        <div style={{ maxWidth: 640 }}>
          <div className="card border" style={cardStyle}>
            <div className="card-body p-4">
              <p style={{ fontSize: 13 }} className="text-muted mb-3">
                Only these domains can embed this bot. Use <code>*.example.com</code> for subdomains.
              </p>
              {bot.domains.length === 0 ? (
                <div className="alert alert-warning py-2 mb-3" style={{ fontSize: 13 }}>
                  No domains configured — the widget will be blocked everywhere.
                </div>
              ) : (
                <div className="border rounded mb-3" style={{ borderRadius: 8, overflow: 'hidden' }}>
                  {bot.domains.map((d, i) => (
                    <div
                      key={d.id}
                      className="d-flex align-items-center justify-content-between px-3 py-2"
                      style={{ borderBottom: i < bot.domains.length - 1 ? '1px solid var(--bs-border-color)' : 'none' }}
                    >
                      <code style={{ fontSize: 13 }}>{d.domain}</code>
                      <button
                        className="btn btn-sm text-danger p-1"
                        onClick={() => removeDomain.mutate(d.id)}
                        title="Remove"
                        style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="d-flex gap-2">
                <input
                  type="text"
                  className="form-control"
                  placeholder="example.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && newDomain.trim() && addDomain.mutate()}
                />
                <button
                  className="btn btn-primary btn-icon"
                  onClick={() => addDomain.mutate()}
                  disabled={!newDomain.trim() || addDomain.isPending}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Install tab */}
      {tab === 'install' && (
        <div className="d-flex flex-column gap-3" style={{ maxWidth: 640 }}>
          <div className="card border" style={cardStyle}>
            <div className="card-body p-4">
              <h6 className="fw-bold mb-1" style={{ fontSize: 14 }}>Embed Script</h6>
              <p className="text-muted mb-3" style={{ fontSize: 13 }}>
                Paste this snippet before the <code>&lt;/body&gt;</code> tag on your website.
              </p>
              <div className="code-block mb-3">{embedCode}</div>
              <CopyButton text={embedCode} label="Copy Code" />
            </div>
          </div>
          <div className="card border" style={cardStyle}>
            <div className="card-body p-4">
              <h6 className="fw-bold mb-1" style={{ fontSize: 14 }}>Public Bot Key</h6>
              <p className="text-muted mb-3" style={{ fontSize: 13 }}>
                Use this key with the widget SDK or custom integrations.
              </p>
              <div className="d-flex align-items-center gap-2">
                <code
                  className="flex-grow-1 p-2 rounded border"
                  style={{ fontSize: 13, background: 'var(--bs-secondary-bg)' }}
                >
                  {bot.public_key}
                </code>
                <CopyButton text={bot.public_key} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
