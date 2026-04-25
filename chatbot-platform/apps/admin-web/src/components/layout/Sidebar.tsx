import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/bots', label: 'Bots', icon: '🤖' },
  { to: '/sources', label: 'Knowledge', icon: '📚' },
  { to: '/conversations', label: 'Conversations', icon: '💬' },
  { to: '/leads', label: 'Leads', icon: '📋' },
  { to: '/analytics', label: 'Analytics', icon: '📈' },
]

export default function Sidebar() {
  return (
    <nav className="d-flex flex-column bg-dark text-white p-3" style={{ width: 220, minHeight: '100vh' }}>
      <div className="mb-4 fw-bold fs-5">Chatbot Platform</div>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `nav-link text-white py-2 px-2 rounded mb-1 ${isActive ? 'bg-primary' : ''}`
          }
        >
          {item.icon} {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
