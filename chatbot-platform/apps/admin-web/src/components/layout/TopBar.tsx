import { useAuthStore } from '../../lib/auth'
import { useWorkspaceStore } from '../../lib/workspace'

export default function TopBar() {
  const { user, logout } = useAuthStore()
  const { workspaces, activeWorkspaceId, setActiveWorkspace } = useWorkspaceStore()

  return (
    <header className="bg-white border-bottom px-4 py-2 d-flex justify-content-between align-items-center">
      <div className="d-flex align-items-center gap-3">
        <span className="text-muted small">Workspace:</span>
        {workspaces.length > 1 ? (
          <select
            className="form-select form-select-sm"
            style={{ width: 200 }}
            value={activeWorkspaceId ?? ''}
            onChange={(e) => setActiveWorkspace(e.target.value)}
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>{ws.name}</option>
            ))}
          </select>
        ) : (
          <span className="small fw-medium">{workspaces[0]?.name ?? '—'}</span>
        )}
      </div>
      <div className="d-flex align-items-center gap-3">
        <span className="small text-muted">{user?.email}</span>
        <button className="btn btn-sm btn-outline-danger" onClick={logout}>Logout</button>
      </div>
    </header>
  )
}
