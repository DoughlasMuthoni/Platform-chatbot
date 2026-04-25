const EMBED_CODE = `<script src="https://your-domain.com/static/widget.js" data-bot="YOUR_BOT_KEY"></script>`

export default function App() {
  return (
    <div>
      <nav className="navbar navbar-dark bg-dark px-4">
        <span className="navbar-brand fw-bold">Chatbot Platform</span>
        <a href="http://localhost:3000" className="btn btn-sm btn-outline-light">Admin Panel →</a>
      </nav>

      <div className="container py-5">
        <div className="text-center mb-5">
          <h1 className="display-5 fw-bold">Add AI chat to any website</h1>
          <p className="lead text-muted">One line of code. Answers from your content only. No hallucinations.</p>
        </div>

        <div className="row justify-content-center mb-5">
          <div className="col-md-8">
            <div className="card">
              <div className="card-header bg-dark text-white d-flex align-items-center gap-2">
                <span className="badge bg-danger" style={{ width: 12, height: 12, borderRadius: '50%' }}></span>
                <span className="badge bg-warning" style={{ width: 12, height: 12, borderRadius: '50%' }}></span>
                <span className="badge bg-success" style={{ width: 12, height: 12, borderRadius: '50%' }}></span>
                <span className="ms-2 small text-muted">index.html</span>
              </div>
              <div className="card-body bg-dark">
                <pre className="text-success mb-0" style={{ fontSize: 14 }}>{EMBED_CODE}</pre>
              </div>
            </div>
            <div className="text-center mt-3">
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigator.clipboard.writeText(EMBED_CODE)}
              >
                Copy embed code
              </button>
            </div>
          </div>
        </div>

        <div className="row g-4 mb-5">
          {[
            { icon: '🎯', title: 'Grounded answers', desc: 'Only answers from your approved content. No hallucinations.' },
            { icon: '⚡', title: 'Streaming responses', desc: 'Token-by-token streaming for a fast perceived UX.' },
            { icon: '🔒', title: 'Tenant isolation', desc: 'Each bot\'s knowledge is completely isolated.' },
            { icon: '📊', title: 'Analytics & leads', desc: 'Track conversations, capture leads, find knowledge gaps.' },
          ].map((f) => (
            <div key={f.title} className="col-md-3">
              <div className="card h-100 text-center p-3">
                <div className="fs-2 mb-2">{f.icon}</div>
                <h6>{f.title}</h6>
                <p className="text-muted small mb-0">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <p className="text-muted">The chat widget in the bottom-right corner is a live demo.</p>
          <p className="small text-muted">Run the seed script to populate it with demo FAQs.</p>
        </div>
      </div>
    </div>
  )
}
