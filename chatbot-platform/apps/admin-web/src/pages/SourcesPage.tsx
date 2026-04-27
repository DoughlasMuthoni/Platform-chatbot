import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useWorkspaceId } from '../hooks/useWorkspaceId'

interface Source {
  id: string
  name: string
  source_type: string
  status: string
  chunk_count: number
  bot_id: string
  error_message: string | null
  created_at: string
}

type SourceTab = 'text' | 'faq' | 'upload'

const STATUS_COLORS: Record<string, string> = {
  indexed: 'success', indexing: 'warning', pending: 'secondary', failed: 'danger', disabled: 'dark',
}

export default function SourcesPage() {
  const workspaceId = useWorkspaceId()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [modalTab, setModalTab] = useState<SourceTab>('text')

  const [botIdForSource, setBotIdForSource] = useState('')
  const [textForm, setTextForm] = useState({ name: '', content: '' })
  const [faqForm, setFaqForm] = useState<Array<{ question: string; answer: string }>>([{ question: '', answer: '' }])
  const [uploadName, setUploadName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState('')

  const { data: sources = [], isLoading } = useQuery<Source[]>({
    queryKey: ['sources', workspaceId],
    queryFn: () => api.get(`/sources?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
    refetchInterval: (query) => {
      const sources = query.state.data as Source[] | undefined
      if (sources?.some((s) => s.status === 'indexing' || s.status === 'pending')) return 4000
      return false
    },
  })

  const { data: bots = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ['bots', workspaceId],
    queryFn: () => api.get(`/bots?workspace_id=${workspaceId}`).then((r) => r.data),
    enabled: !!workspaceId,
  })

  const addText = useMutation({
    mutationFn: () =>
      api.post('/sources/text', {
        workspace_id: workspaceId,
        bot_id: botIdForSource,
        name: textForm.name,
        content: textForm.content,
      }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal() },
    onError: () => setFormError('Failed to add text source.'),
  })

  const addFaq = useMutation({
    mutationFn: () =>
      api.post('/sources/faq', {
        workspace_id: workspaceId,
        bot_id: botIdForSource,
        name: textForm.name || 'FAQ',
        faqs: faqForm.filter((p) => p.question.trim() && p.answer.trim()),
      }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal() },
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
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sources'] }); closeModal() },
    onError: () => setFormError('Failed to upload file.'),
  })

  const reindex = useMutation({
    mutationFn: (id: string) => api.post(`/sources/${id}/reindex?workspace_id=${workspaceId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sources'] }),
  })

  const toggle = useMutation({
    mutationFn: (id: string) => api.post(`/sources/${id}/toggle?workspace_id=${workspaceId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sources'] }),
  })

  const closeModal = () => {
    setShowModal(false)
    setFormError('')
    setTextForm({ name: '', content: '' })
    setFaqForm([{ question: '', answer: '' }])
    setUploadName('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!botIdForSource) { setFormError('Please select a bot.'); return }
    if (modalTab === 'text') {
      if (!textForm.name || !textForm.content) { setFormError('Name and content are required.'); return }
      addText.mutate()
    } else if (modalTab === 'faq') {
      const valid = faqForm.filter((p) => p.question.trim() && p.answer.trim())
      if (valid.length === 0) { setFormError('Add at least one Q&A pair.'); return }
      addFaq.mutate()
    } else {
      if (!fileRef.current?.files?.[0]) { setFormError('Please select a file.'); return }
      addUpload.mutate()
    }
  }

  const isPending = addText.isPending || addFaq.isPending || addUpload.isPending

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Knowledge Sources</h4>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setBotIdForSource(bots[0]?.id ?? '') }}>
          + Add Source
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-5">Loading…</div>
      ) : sources.length === 0 ? (
        <div className="card p-5 text-center text-muted">
          <div className="fs-1 mb-3">📚</div>
          <p className="mb-3">No knowledge sources yet. Add text, FAQs, or upload a file to get started.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Source</button>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr><th>Name</th><th>Type</th><th>Status</th><th>Chunks</th><th>Added</th><th></th></tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="fw-medium">{s.name}</td>
                  <td><span className="badge bg-info text-dark">{s.source_type}</span></td>
                  <td>
                    <span className={`badge bg-${STATUS_COLORS[s.status] ?? 'secondary'}`}>
                      {s.status}
                    </span>
                    {s.status === 'failed' && s.error_message && (
                      <div className="small text-danger mt-1" style={{ maxWidth: 220 }}>
                        {s.error_message}
                      </div>
                    )}
                  </td>
                  <td>{s.chunk_count}</td>
                  <td className="small text-muted">{new Date(s.created_at).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-secondary me-1"
                      onClick={() => reindex.mutate(s.id)}
                      title="Re-index this source"
                    >
                      Re-index
                    </button>
                    <button
                      className={`btn btn-sm ${s.status === 'disabled' ? 'btn-outline-success' : 'btn-outline-warning'}`}
                      onClick={() => toggle.mutate(s.id)}
                      title={s.status === 'disabled' ? 'Enable' : 'Disable'}
                    >
                      {s.status === 'disabled' ? 'Enable' : 'Disable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add Knowledge Source</h5>
                <button className="btn-close" onClick={closeModal} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2">{formError}</div>}

                  <div className="mb-3">
                    <label className="form-label">Bot <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      value={botIdForSource}
                      onChange={(e) => setBotIdForSource(e.target.value)}
                    >
                      <option value="">Select a bot…</option>
                      {bots.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <ul className="nav nav-tabs mb-3">
                    {(['text', 'faq', 'upload'] as SourceTab[]).map((t) => (
                      <li key={t} className="nav-item">
                        <button
                          type="button"
                          className={`nav-link ${modalTab === t ? 'active' : ''}`}
                          onClick={() => { setModalTab(t); setFormError('') }}
                        >
                          {t === 'text' ? 'Text' : t === 'faq' ? 'FAQ' : 'File Upload'}
                        </button>
                      </li>
                    ))}
                  </ul>

                  {modalTab === 'text' && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Source Name</label>
                        <input
                          className="form-control"
                          value={textForm.name}
                          onChange={(e) => setTextForm({ ...textForm, name: e.target.value })}
                          placeholder="e.g. About Us Page"
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Content</label>
                        <textarea
                          className="form-control"
                          rows={8}
                          value={textForm.content}
                          onChange={(e) => setTextForm({ ...textForm, content: e.target.value })}
                          placeholder="Paste your content here…"
                        />
                      </div>
                    </>
                  )}

                  {modalTab === 'faq' && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Source Name</label>
                        <input
                          className="form-control"
                          value={textForm.name}
                          onChange={(e) => setTextForm({ ...textForm, name: e.target.value })}
                          placeholder="e.g. Product FAQs"
                        />
                      </div>
                      {faqForm.map((pair, i) => (
                        <div key={i} className="border rounded p-3 mb-2">
                          <div className="d-flex justify-content-between mb-2">
                            <label className="small text-muted">Q&A #{i + 1}</label>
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
                            onChange={(e) => {
                              const updated = [...faqForm]
                              updated[i] = { ...pair, question: e.target.value }
                              setFaqForm(updated)
                            }}
                            placeholder="Question"
                          />
                          <textarea
                            className="form-control"
                            rows={2}
                            value={pair.answer}
                            onChange={(e) => {
                              const updated = [...faqForm]
                              updated[i] = { ...pair, answer: e.target.value }
                              setFaqForm(updated)
                            }}
                            placeholder="Answer"
                          />
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setFaqForm([...faqForm, { question: '', answer: '' }])}
                      >
                        + Add Q&A Pair
                      </button>
                    </>
                  )}

                  {modalTab === 'upload' && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Display Name</label>
                        <input
                          className="form-control"
                          value={uploadName}
                          onChange={(e) => setUploadName(e.target.value)}
                          placeholder="Optional — defaults to file name"
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">File</label>
                        <input
                          ref={fileRef}
                          type="file"
                          className="form-control"
                          accept=".pdf,.txt,.docx,.csv"
                        />
                        <div className="form-text">Supported: PDF, TXT, DOCX, CSV — max 20 MB</div>
                      </div>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={isPending}>
                    {isPending ? 'Uploading…' : 'Add Source'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
