import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, AlertCircle } from 'lucide-react'
import { useAuthStore } from '../lib/auth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch {
      setError('Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo-wrap">
          <Bot size={24} color="#fff" />
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 700, textAlign: 'center', marginBottom: 4 }}>
          Welcome back
        </h1>
        <p style={{ textAlign: 'center', fontSize: 13, marginBottom: 28 }} className="text-muted">
          Sign in to your BotPlatform admin
        </p>

        {error && (
          <div className="d-flex align-items-center gap-2 alert alert-danger py-2 mb-3" style={{ fontSize: 13 }}>
            <AlertCircle size={15} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: 13, fontWeight: 500 }}>Email address</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoFocus
            />
          </div>
          <div className="mb-4">
            <label className="form-label" style={{ fontSize: 13, fontWeight: 500 }}>Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary w-100 btn-icon"
            disabled={loading}
            style={{ height: 40, fontWeight: 600 }}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm" />
                Signing in…
              </>
            ) : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
