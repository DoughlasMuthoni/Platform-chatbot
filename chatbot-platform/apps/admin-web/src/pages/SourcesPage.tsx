import { useState, useRef, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen, Plus, RefreshCw, ToggleLeft, ToggleRight,
  FileText, HelpCircle, Upload, Trash2, AlertTriangle,
  CheckCircle, Clock, XCircle, Loader2, Bot,
} from 'lucide-react'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'
import EmptyState from '../components/EmptyState'
import SkeletonRows from '../components/SkeletonRows'
import { useToast } from '../hooks/useToast'

interface Source {
  id: string
  name: string
  source_type: string
  status: string
  chunk_count: number | null
  bot_id: string
  error_message: string | null
  created_at: string
}

type SourceTab = 'text' | 'faq' | 'upload'

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string; bg: string }> = {
  indexed:   { icon: <CheckCircle size={11} />, label: 'Indexed',   color: '#16a34a', bg: 'rgba(34,197,94,0.12)' },
  indexing:  { icon: <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />, label: 'Indexing', color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)' },
  pending:   { icon: <Clock size={11} />,       label: 'Pending',   color: '#78716c', bg: 'rgba(120,113,108,0.1)' },
  failed:    { icon: <AlertTriangle size={11} />, label: 'Failed',  color: '#dc2626', bg: 'rgba(239,68,68,0.12)' },
  disabled:  { icon: <XCircle size={11} />,     label: 'Disabled',  color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
}

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; label: string }> = {
  text:   { icon: <FileText size={11} />,   label: 'Text' },
  faq:    { icon: <HelpCircle size={11} />, label: 'FAQ' },
  upload: { icon: <Upload size={11} />,     label: 'File' },
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { icon: <Clock size={11} />, label: status, color: '#64748b', bg: 'rgba(100,116,139,0.1)' }
  return (
    <span
      className="d-inline-flex align-items-center gap-1"
      style={{
        padding: '2px 8px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? { icon: <FileText size={11} />, label: type }
  return (
    <span className="d-inline-flex align-items-center gap-1 badge bg-secondary bg-opacity-10 text-secondary fw-medium" style={{ fontSize: 11 }}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(str: string) {
  const diff = Date.now() - new Date(str).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7)  return `${days}d ago`
  return new Date(str).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function ChunkCount({ status, count }: { status: string; count: number | null }) {
  if (status === 'pending' || status === 'indexing') {
    return <span className="text-muted small">—</span>
  }
  if (status === 'failed' || status === 'disabled') {
    return <span className="text-muted small">—</span>
  }
  return (
    <span className="small text-muted">
      {(count ?? 0).toLocaleString()}
    </span>
  )
}

// ── Filter pill sets ──────────────────────────────────────────────────────────

const STATUS_FILTERS = ['', 'indexed', 'pending', 'indexing', 'failed', 'disabled']
const TYPE_FILTERS   = ['', 'text', 'faq', 'upload']

function PillBar({
  options,
  labels,
  value,
  onChange,
}: {
  options: string[]
  labels?: Record<string, string>
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="d-flex gap-1 flex-wrap">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className="btn btn-sm"
          style={{
            borderRadius: 20,
            fontSize: 12,
            padding: '3px 12px',
            fontWeight: value === opt ? 600 : 400,
            background: value === opt ? '#6366f1' : 'transparent',
            color: value === opt ? '#fff' : 'var(--bs-secondary-color)',
            border: value === opt ? '1px solid #6366f1' : '1px solid var(--bs-border-color)',
          }}
        >
          {opt === '' ? 'All' : (labels?.[opt] ?? (opt.charAt(0).toUpperCase() + opt.slice(1)))}
        </button>
      ))}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function SourcesPage() {
  const workspaceId = useWorkspaceId()
  const queryClient = useQueryClient()
  const toast = useToast()

  // Modal state
  const [showModal, setShowModal]       = useState(false)
  const [modalTab, setModalTab]         = useState<SourceTab>('text')
  const [botIdForSource, setBotIdForSource] = useState('')
  const [textForm, setTextForm]         = useState({ name: '', content: '' })
  const [faqName, setFaqName]           = useState('')
  const [faqForm, setFaqForm]           = useState([{ question: '', answer: '' }])
  const [uploadName, setUploadName]     = useState('')
  const [selectedFileName, setSelectedFileName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError]       = useState('')

  // Table filter state
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter]     = useState('')

  // Inline delete confirmation
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  // ── Queries ────────────────────────────────────────────────────────────────

  const { data: sources = [], isLoading } = useQuery<Source[]>({
    queryKey: ['sources', workspaceId],
    queryFn: () => api.get(`/sources?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
    refetchInterval: (query) => {
      const data = query.state.data as Source[] | undefined
      return data?.some((s) => s.status === 'indexing' || s.status === 'pending') ? 4000 : false
    },
  })

  const { data: bots = [] } = useQuery<Array<{ id: string; name: string; brand_color: string | null }>>({
    queryKey: ['bots', workspaceId],
    queryFn: () => api.get(`/bots?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const botMap = useMemo(
    () => Object.fromEntries(bots.map((b) => [b.id, b])),
    [bots],
  )

  const filtered = useMemo(() => {
    return sources.filter((s) => {
      if (statusFilter && s.status !== statusFilter) return false
      if (typeFilter && s.source_type !== typeFilter) return false
      return true
    })
  }, [sources, statusFilter, typeFilter])

  // ── Mutations ──────────────────────────────────────────────────────────────

  const addText = useMutation({
    mutationFn: () => api.post('/sources/text', {
      workspace_id: workspaceId, bot_id: botIdForSource,
      name: textForm.name, content: textForm.content,
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal(); toast('success', 'Text source added') },
    onError: () => setFormError('Failed to add text source.'),
  })

  const addFaq = useMutation({
    mutationFn: () => api.post('/sources/faq', {
      workspace_id: workspaceId, bot_id: botIdForSource,
      name: faqName || 'FAQ',
      faqs: faqForm.filter((p) => p.question.trim() && p.answer.trim()),
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal(); toast('success', 'FAQ source added') },
    onError: () => setFormError('Failed to add FAQ source.'),
  })

  const addUpload = useMutation({
    mutationFn: () => {
      const file = fileRef.current?.files?.[0]
      if (!file) throw new Error('No file')
      const fd = new FormData()
      fd.append('file', file)
      fd.append('workspace_id', workspaceId)
      fd.append('bot_id', botIdForSource)
      fd.append('name', uploadName || file.name)
      return api.post('/sources/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal(); toast('success', 'File uploaded and queued for indexing') },
    onError: () => setFormError('Failed to upload file.'),
  })

  const reindex = useMutation({
    mutationFn: (id: string) => api.post(`/sources/${id}/reindex?workspace_id=${workspaceId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); toast('info', 'Re-indexing started') },
    onError: () => toast('error', 'Re-index failed'),
  })

  const toggle = useMutation({
    mutationFn: (id: string) => api.post(`/sources/${id}/toggle?workspace_id=${workspaceId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sources'] }),
    onError: () => toast('error', 'Failed to toggle source'),
  })

  const deleteSource = useMutation({
    mutationFn: (id: string) => api.delete(`/sources/${id}?workspace_id=${workspaceId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); setConfirmDelete(null); toast('success', 'Source deleted') },
    onError: () => { toast('error', 'Failed to delete source'); setConfirmDelete(null) },
  })

  // ── Modal helpers ──────────────────────────────────────────────────────────

  const openModal = () => {
    setBotIdForSource(bots[0]?.id ?? '')
    setShowModal(true)
    setFormError('')
  }

  const closeModal = () => {
    setShowModal(false)
    setFormError('')
    setTextForm({ name: '', content: '' })
    setFaqName('')
    setFaqForm([{ question: '', answer: '' }])
    setUploadName('')
    setSelectedFileName('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const isPending = addText.isPending || addFaq.isPending || addUpload.isPending

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!botIdForSource) { setFormError('Please select a bot.'); return }
    if (modalTab === 'text') {
      if (!textForm.name.trim()) { setFormError('Source name is required.'); return }
      if (!textForm.content.trim()) { setFormError('Content is required.'); return }
      addText.mutate()
    } else if (modalTab === 'faq') {
      if (!faqForm.some((p) => p.question.trim() && p.answer.trim())) { setFormError('Add at least one Q&A pair.'); return }
      addFaq.mutate()
    } else {
      if (!fileRef.current?.files?.[0]) { setFormError('Please select a file.'); return }
      addUpload.mutate()
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Knowledge Sources</h1>
          <p className="page-subtitle">
            Content your bots use to answer questions
            {!isLoading && (
              <span className="ms-2 text-muted" style={{ fontSize: 12 }}>
                · {filtered.length}{sources.length !== filtered.length ? ` of ${sources.length}` : ''} sources
              </span>
            )}
          </p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={openModal}>
          <Plus size={15} /> Add Source
        </button>
      </div>

      {/* Filters */}
      {sources.length > 0 && (
        <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <span className="text-muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>Status</span>
            <PillBar
              options={STATUS_FILTERS}
              labels={{ indexed: 'Indexed', pending: 'Pending', indexing: 'Indexing', failed: 'Failed', disabled: 'Disabled' }}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="text-muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>Type</span>
            <PillBar
              options={TYPE_FILTERS}
              labels={{ text: 'Text', faq: 'FAQ', upload: 'File' }}
              value={typeFilter}
              onChange={setTypeFilter}
            />
          </div>
        </div>
      )}

      {/* Table */}
      <div className="admin-table-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Name</th>
              <th>Bot</th>
              <th>Type</th>
              <th>Status</th>
              <th>Chunks</th>
              <th>Added</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows cols={7} rows={4} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  {sources.length === 0 ? (
                    <EmptyState
                      icon={<BookOpen size={24} color="#6366f1" />}
                      title="No knowledge sources yet"
                      description="Add text, FAQs, or upload files to give your bot the knowledge it needs."
                      action={
                        <button className="btn btn-primary btn-sm btn-icon" onClick={openModal}>
                          <Plus size={14} /> Add Source
                        </button>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={<BookOpen size={24} color="#94a3b8" />}
                      title="No sources match your filters"
                      description="Try adjusting the status or type filter above."
                    />
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((s) => {
                const bot = botMap[s.bot_id]
                const isConfirmingDelete = confirmDelete === s.id
                return (
                  <tr key={s.id}>
                    <td>
                      <div className="fw-medium" style={{ fontSize: 14 }}>{s.name}</div>
                      {s.status === 'failed' && s.error_message && (
                        <div
                          className="d-inline-flex align-items-center gap-1 mt-1"
                          style={{
                            fontSize: 11, color: '#dc2626',
                            background: 'rgba(239,68,68,0.08)',
                            padding: '1px 7px', borderRadius: 10,
                          }}
                          title={s.error_message}
                        >
                          <AlertTriangle size={10} />
                          {s.error_message.length > 55 ? s.error_message.slice(0, 55) + '…' : s.error_message}
                        </div>
                      )}
                    </td>
                    <td>
                      {bot ? (
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: 20, height: 20, background: bot.brand_color || '#6366f1', color: '#fff', fontSize: 9, fontWeight: 700 }}
                          >
                            {bot.name.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontSize: 13 }}>{bot.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted small d-flex align-items-center gap-1">
                          <Bot size={12} /> Unknown
                        </span>
                      )}
                    </td>
                    <td><TypeBadge type={s.source_type} /></td>
                    <td><StatusBadge status={s.status} /></td>
                    <td><ChunkCount status={s.status} count={s.chunk_count} /></td>
                    <td>
                      <span className="small text-muted" title={fmtDate(s.created_at)}>
                        {timeAgo(s.created_at)}
                      </span>
                    </td>
                    <td>
                      {isConfirmingDelete ? (
                        <div className="d-flex align-items-center gap-2">
                          <span className="text-danger" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>Delete?</span>
                          <button
                            className="btn btn-sm btn-danger"
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            onClick={() => deleteSource.mutate(s.id)}
                            disabled={deleteSource.isPending}
                          >
                            {deleteSource.isPending ? <span className="spinner-border spinner-border-sm" style={{ width: 10, height: 10 }} /> : 'Yes'}
                          </button>
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            onClick={() => setConfirmDelete(null)}
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="d-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-secondary btn-icon"
                            onClick={() => reindex.mutate(s.id)}
                            disabled={s.status === 'indexing'}
                            title="Re-index this source"
                          >
                            <RefreshCw size={12} style={s.status === 'indexing' ? { animation: 'spin 1s linear infinite' } : undefined} />
                            Re-index
                          </button>
                          <button
                            className={`btn btn-sm btn-icon ${s.status === 'disabled' ? 'btn-outline-success' : 'btn-outline-secondary'}`}
                            onClick={() => toggle.mutate(s.id)}
                            title={s.status === 'disabled' ? 'Enable source' : 'Disable source'}
                          >
                            {s.status === 'disabled' ? <ToggleLeft size={13} /> : <ToggleRight size={13} />}
                            {s.status === 'disabled' ? 'Enable' : 'Disable'}
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger btn-icon"
                            onClick={() => setConfirmDelete(s.id)}
                            title="Delete source"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Source Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box modal-box-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-box-header">
              <h5 className="modal-box-title">Add Knowledge Source</h5>
              <button className="btn-close" onClick={closeModal} />
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-box-body" style={{ maxHeight: 'calc(80vh - 160px)', overflowY: 'auto' }}>
                {formError && (
                  <div className="alert alert-danger py-2 mb-3 d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                    <AlertTriangle size={14} />
                    {formError}
                  </div>
                )}

                {/* Bot selector */}
                <div className="mb-3">
                  <label className="form-label fw-medium" style={{ fontSize: 13 }}>
                    Bot <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={botIdForSource}
                    onChange={(e) => setBotIdForSource(e.target.value)}
                  >
                    <option value="">Select a bot…</option>
                    {bots.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                {/* Source type tabs */}
                <ul className="nav nav-tabs mb-3">
                  {(['text', 'faq', 'upload'] as SourceTab[]).map((t) => (
                    <li key={t} className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${modalTab === t ? 'active' : ''}`}
                        onClick={() => { setModalTab(t); setFormError('') }}
                      >
                        {t === 'text' ? 'Paste Text' : t === 'faq' ? 'FAQ Pairs' : 'Upload File'}
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Text form */}
                {modalTab === 'text' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label fw-medium" style={{ fontSize: 13 }}>
                        Source Name <span className="text-danger">*</span>
                      </label>
                      <input
                        className="form-control"
                        value={textForm.name}
                        onChange={(e) => setTextForm({ ...textForm, name: e.target.value })}
                        placeholder="e.g. About Us Page"
                      />
                    </div>
                    <div className="mb-1">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="form-label fw-medium mb-0" style={{ fontSize: 13 }}>
                          Content <span className="text-danger">*</span>
                        </label>
                        <span className="text-muted" style={{ fontSize: 11 }}>
                          {textForm.content.length.toLocaleString()} chars
                        </span>
                      </div>
                      <textarea
                        className="form-control"
                        rows={9}
                        value={textForm.content}
                        onChange={(e) => setTextForm({ ...textForm, content: e.target.value })}
                        placeholder="Paste your content here…"
                      />
                    </div>
                  </>
                )}

                {/* FAQ form */}
                {modalTab === 'faq' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label fw-medium" style={{ fontSize: 13 }}>Source Name</label>
                      <input
                        className="form-control"
                        value={faqName}
                        onChange={(e) => setFaqName(e.target.value)}
                        placeholder="e.g. Product FAQs"
                      />
                    </div>
                    {faqForm.map((pair, i) => (
                      <div key={i} className="border rounded p-3 mb-2" style={{ borderRadius: 8 }}>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="small fw-medium text-muted">Q&A #{i + 1}</span>
                          {faqForm.length > 1 && (
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0"
                              onClick={() => setFaqForm(faqForm.filter((_, j) => j !== i))}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          className="form-control mb-2"
                          value={pair.question}
                          placeholder="Question"
                          onChange={(e) => {
                            const u = [...faqForm]; u[i] = { ...pair, question: e.target.value }; setFaqForm(u)
                          }}
                        />
                        <textarea
                          className="form-control"
                          rows={2}
                          value={pair.answer}
                          placeholder="Answer"
                          onChange={(e) => {
                            const u = [...faqForm]; u[i] = { ...pair, answer: e.target.value }; setFaqForm(u)
                          }}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary btn-icon"
                      onClick={() => setFaqForm([...faqForm, { question: '', answer: '' }])}
                    >
                      <Plus size={13} /> Add Q&A Pair
                    </button>
                  </>
                )}

                {/* Upload form */}
                {modalTab === 'upload' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label fw-medium" style={{ fontSize: 13 }}>Display Name</label>
                      <input
                        className="form-control"
                        value={uploadName}
                        onChange={(e) => setUploadName(e.target.value)}
                        placeholder="Optional — defaults to file name"
                      />
                    </div>
                    <div className="mb-1">
                      <label className="form-label fw-medium" style={{ fontSize: 13 }}>
                        File <span className="text-danger">*</span>
                      </label>
                      <input
                        ref={fileRef}
                        type="file"
                        accept=".pdf,.txt,.docx,.csv"
                        style={{ display: 'none' }}
                        onChange={(e) => setSelectedFileName(e.target.files?.[0]?.name ?? '')}
                      />
                      <div
                        onClick={() => fileRef.current?.click()}
                        className="border rounded text-center"
                        style={{
                          borderStyle: 'dashed',
                          borderRadius: 10,
                          padding: '28px 20px',
                          cursor: 'pointer',
                          background: selectedFileName ? 'rgba(99,102,241,0.04)' : '#fafafa',
                          borderColor: selectedFileName ? '#6366f1' : '#cbd5e1',
                          transition: 'border-color 0.15s, background 0.15s',
                        }}
                      >
                        <Upload size={22} className="mb-2" style={{ color: selectedFileName ? '#6366f1' : '#94a3b8' }} />
                        {selectedFileName ? (
                          <>
                            <div style={{ fontWeight: 600, fontSize: 13, color: '#6366f1' }}>{selectedFileName}</div>
                            <div className="text-muted mt-1" style={{ fontSize: 12 }}>Click to change file</div>
                          </>
                        ) : (
                          <>
                            <div style={{ fontWeight: 500, fontSize: 13 }}>Click to choose a file</div>
                            <div className="text-muted mt-1" style={{ fontSize: 12 }}>PDF, TXT, DOCX, CSV — max 20 MB</div>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="modal-box-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-icon" disabled={isPending}>
                  {isPending && <span className="spinner-border spinner-border-sm" />}
                  {isPending ? 'Saving…' : 'Add Source'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
