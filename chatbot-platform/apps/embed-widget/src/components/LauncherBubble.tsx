import { useState } from 'react'

interface Props {
  onClick: () => void
  isOpen: boolean
  color: string
  botName?: string
  position?: string
  theme?: string
}

function lighten(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (num >> 16) + amount)
  const g = Math.min(255, ((num >> 8) & 0xff) + amount)
  const b = Math.min(255, (num & 0xff) + amount)
  return `rgb(${r},${g},${b})`
}

// SVG icons — no emoji, consistent across all OS/browsers
function IconChat() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 3C7.03 3 3 6.81 3 11.5c0 2.05.78 3.93 2.07 5.38L4 21l4.45-1.45C9.52 19.83 10.74 20 12 20c4.97 0 9-3.81 9-8.5S16.97 3 12 3z"
        fill="white"
      />
      <circle cx="8.5" cy="11.5" r="1.2" fill={`rgba(0,0,0,0.35)`} />
      <circle cx="12" cy="11.5" r="1.2" fill={`rgba(0,0,0,0.35)`} />
      <circle cx="15.5" cy="11.5" r="1.2" fill={`rgba(0,0,0,0.35)`} />
    </svg>
  )
}

function IconClose() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 4L14 14M14 4L4 14" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export default function LauncherBubble({
  onClick,
  isOpen,
  color,
  botName = 'Assistant',
  position = 'bottom-right',
  theme = 'light',
}: Props) {
  const [hovered, setHovered]         = useState(false)
  const [labelDismissed, setLabelDismissed] = useState(false)
  // Show notification dot until chat is first opened
  const [showDot, setShowDot]         = useState(true)

  const isLeft = position === 'bottom-left'
  const isDark = theme === 'dark'

  const handleOpen = () => {
    setShowDot(false)
    onClick()
  }

  // Inject dynamic pulse keyframes so the glow matches the brand color
  const STYLES = `
    @keyframes chatbot-pulse-dynamic {
      0%   { box-shadow: 0 6px 24px ${color}55, 0 0 0 0 ${color}66; }
      60%  { box-shadow: 0 6px 24px ${color}55, 0 0 0 14px ${color}00; }
      100% { box-shadow: 0 6px 24px ${color}55, 0 0 0 0 ${color}00; }
    }
    @keyframes chatbot-label-in {
      from { opacity: 0; transform: ${isLeft ? 'translateX(-10px)' : 'translateX(10px)'}; }
      to   { opacity: 1; transform: translateX(0); }
    }
    @keyframes chatbot-dot-appear {
      0%   { transform: scale(0); }
      70%  { transform: scale(1.3); }
      100% { transform: scale(1); }
    }
  `

  const showLabel = !isOpen && !labelDismissed

  return (
    <>
      <style>{STYLES}</style>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexDirection: isLeft ? 'row-reverse' : 'row',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}>

        {/* ── Label tooltip ── */}
        {showLabel && (
          <div style={{
            animation: 'chatbot-label-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            background: isDark ? '#1c1c1f' : '#ffffff',
            borderRadius: 14,
            boxShadow: isDark
              ? '0 4px 20px rgba(0,0,0,0.45), 0 1px 4px rgba(0,0,0,0.3)'
              : '0 4px 20px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.06)',
            border: isDark ? '1px solid #2e2e32' : '1px solid rgba(0,0,0,0.07)',
            overflow: 'hidden',
          }}>
            {/* Colored left accent bar */}
            <div style={{ width: 4, alignSelf: 'stretch', background: color, flexShrink: 0 }} />

            <div style={{ padding: '10px 12px', cursor: 'pointer' }} onClick={handleOpen}>
              <div style={{
                fontSize: 12, fontWeight: 600,
                color: isDark ? '#a1a1aa' : '#6b7280',
                marginBottom: 2,
                letterSpacing: '0.02em',
              }}>
                {botName}
              </div>
              <div style={{
                fontSize: 13.5, fontWeight: 500,
                color: isDark ? '#f4f4f5' : '#111827',
                whiteSpace: 'nowrap',
              }}>
                👋 How can I help you?
              </div>
            </div>

            {/* Dismiss X */}
            <button
              onClick={(e) => { e.stopPropagation(); setLabelDismissed(true) }}
              title="Dismiss"
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '6px 10px 6px 4px', alignSelf: 'flex-start',
                color: isDark ? '#52525b' : '#9ca3af',
                fontSize: 14, lineHeight: 1,
                marginTop: 2,
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* ── Launcher bubble ── */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          {/* Unread notification dot */}
          {showDot && !isOpen && (
            <div style={{
              position: 'absolute',
              top: -2, right: -2,
              width: 13, height: 13,
              borderRadius: '50%',
              background: '#ef4444',
              border: '2px solid #fff',
              zIndex: 1,
              animation: 'chatbot-dot-appear 0.4s cubic-bezier(0.34,1.56,0.64,1) 1.2s both',
            }} />
          )}

          <button
            onClick={handleOpen}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            aria-label={isOpen ? 'Close chat' : 'Open chat'}
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: `linear-gradient(145deg, ${lighten(color, 28)} 0%, ${color} 55%, ${lighten(color, -18)} 100%)`,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              outline: 'none',
              userSelect: 'none',
              transition: 'transform 0.22s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s ease',
              transform: hovered ? 'scale(1.1) translateY(-2px)' : 'scale(1) translateY(0)',
              boxShadow: hovered
                ? `0 10px 28px ${color}55, 0 4px 10px ${color}33`
                : `0 6px 20px ${color}44, 0 2px 6px rgba(0,0,0,0.18)`,
              animation: !isOpen ? 'chatbot-pulse-dynamic 2.8s ease-in-out 2s infinite' : 'none',
            }}
          >
            {/* Icon morphs between chat and close */}
            <div style={{
              transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
              transform: isOpen ? 'rotate(90deg) scale(0.85)' : 'rotate(0deg) scale(1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {isOpen ? <IconClose /> : <IconChat />}
            </div>
          </button>
        </div>

      </div>
    </>
  )
}
