import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import ToastContainer from '../ToastContainer'
import { useWorkspaceInit } from '../../hooks/useWorkspaceInit'

export default function AppLayout() {
  useWorkspaceInit()

  return (
    <div className="d-flex" style={{ minHeight: '100vh' }}>
      <Sidebar />
      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <TopBar />
        <main className="flex-grow-1 p-4" style={{ background: 'var(--bs-body-bg)' }}>
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}
