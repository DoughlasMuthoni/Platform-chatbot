import { Sun, Moon, LogOut, Building2 } from 'lucide-react'
import { useAuthStore } from '../../lib/auth'
import { useWorkspaceStore } from '../../lib/workspace'
import { useThemeStore } from '../../lib/theme'

function initials(email: string, name?: string) {
  if (name) return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return email.slice(0, 2).toUpperCase()
}

export default function TopBar() {
  const { user, logout } = useAuthStore()
  const { workspaces, activeWorkspaceId, setActiveWorkspace } = useWorkspaceStore()
  const { dark, toggle } = useThemeStore()

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0]

  return (
    <header className="admin-topbar">
      <div className="topbar-workspace">
        <Building2 size={14} />
        {workspaces.length > 1 ? (
          <select
            className="form-select form-select-sm border-0 bg-transparent fw-semibold ps-1"
            style={{ width: 'auto', fontSize: 14, boxShadow: 'none' }}
            value={activeWorkspaceId ?? ''}
            onChange={(e) => setActiveWorkspace(e.target.value)}
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>{ws.name}</option>
            ))}
          </select>
        ) : (
          <span className="topbar-workspace-name">{activeWs?.name ?? '—'}</span>
        )}
      </div>

      <div className="topbar-actions">
        <span className="topbar-email d-none d-md-block">{user?.email}</span>
        <div className="user-avatar" title={user?.email}>
          {initials(user?.email ?? '?', user?.full_name)}
        </div>
        <button
          className="topbar-icon-btn"
          onClick={toggle}
          title={dark ? 'Switch to light' : 'Switch to dark'}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <button
          className="topbar-icon-btn"
          onClick={logout}
          title="Logout"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  )
}
