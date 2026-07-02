import { useEffect, useRef, useState } from 'react'
import ChatPanel from './components/ChatPanel'
import LauncherBubble from './components/LauncherBubble'
import { getWidgetConfig, createSession } from './api/widgetApi'
import { useChatStore } from './store/chatStore'

interface Props {
  botPublicKey: string
  apiBase?: string
}

export default function ChatWidget({ botPublicKey, apiBase = '' }: Props) {
  const [open, setOpen] = useState(false)
  const { setConfig, setSessionToken, config } = useChatStore()

  useEffect(() => {
    if (!botPublicKey) return
    getWidgetConfig(botPublicKey, apiBase).then((cfg) => {
      setConfig(cfg)
      const domain = window.location.origin
      const storageKey = `chatbot_${botPublicKey}_session`
      const cached = sessionStorage.getItem(storageKey)
      if (cached) {
        setSessionToken(cached)
      } else {
        createSession(botPublicKey, domain, apiBase).then((res) => {
          setSessionToken(res.session_token)
          sessionStorage.setItem(storageKey, res.session_token)
        })
      }
    })
  }, [botPublicKey])

  if (!config) return null

  return (
    <div style={{ position: 'fixed', bottom: 20, [config.position === 'bottom-left' ? 'left' : 'right']: 20, zIndex: 999999 }}>
      {open && <ChatPanel onClose={() => setOpen(false)} apiBase={apiBase} />}
      <LauncherBubble onClick={() => setOpen(!open)} isOpen={open} color={config.brand_color} botName={config.name} position={config.position} theme={config.theme} />
    </div>
  )
}
