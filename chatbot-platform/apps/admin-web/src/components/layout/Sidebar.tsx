import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Bot, BookOpen, MessageSquare,
  Users, BarChart3, Bot as BotIcon,
} from 'lucide-react'

const NAV = [
  { to: '/dashboard',     label: 'Dashboard',     icon: LayoutDashboard },
  { to: '/bots',          label: 'Bots',           icon: Bot },
  { to: '/sources',       label: 'Knowledge',      icon: BookOpen },
  { to: '/conversations', label: 'Conversations',  icon: MessageSquare },
  { to: '/leads',         label: 'Leads',          icon: Users },
  { to: '/analytics',     label: 'Analytics',      icon: BarChart3 },
]

export default function Sidebar() {
  return (
    <nav className="admin-sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <BotIcon size={16} color="#fff" />
        </div>
        BotPlatform
      </div>

      <div className="sidebar-nav">
        <div className="sidebar-section-label">Menu</div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-nav-item${isActive ? ' active' : ''}`
            }
          >
            <Icon size={16} className="sidebar-nav-icon" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
