import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useToastStore } from '../hooks/useToast'

const ICONS = {
  success: <CheckCircle size={16} color="#22c55e" />,
  error:   <XCircle size={16} color="#ef4444" />,
  warning: <AlertTriangle size={16} color="#f59e0b" />,
  info:    <Info size={16} color="#6366f1" />,
}

export default function ToastContainer() {
  const { toasts, dismiss } = useToastStore()
  if (!toasts.length) return null

  return (
    <div className="toast-portal">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item toast-${t.type}`}>
          {ICONS[t.type]}
          <span className="toast-msg">{t.message}</span>
          <button className="toast-close" onClick={() => dismiss(t.id)}>
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}
