import { useState, useRef, useEffect } from 'react'
import { useChatStore } from '../store/chatStore'

interface Props {
  onSend: (text: string) => void
  disabled: boolean
}

// ── Emoji data ────────────────────────────────────────────────────────────────

const EMOJI_CATEGORIES = [
  {
    label: 'Smileys',
    emojis: ['😀','😂','🥹','😊','😍','🤔','😅','😭','😤','🤗','😎','🥳','😴','🤯','😱','🙄','😏','🤩','🥰','😘','😬','🤪','😇','😈'],
  },
  {
    label: 'Gestures',
    emojis: ['👍','👎','👌','✌️','🤝','🙏','👋','🤞','💪','🫶','🤜','🤛','👏','🫂','🤙'],
  },
  {
    label: 'Hearts',
    emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','💕','💞','💓','💗','💖','💘','💝','💯'],
  },
  {
    label: 'Symbols',
    emojis: ['✅','❌','⚠️','🔥','⭐','🌟','💫','🎉','🚀','💡','📌','🔑','🏆','🎯','📧','📞','💰','🔔','📢','✨'],
  },
  {
    label: 'Nature',
    emojis: ['🌈','☀️','🌙','⚡','🌸','🌺','🌊','🍀','🌍','❄️','🍂','🌻','🌿'],
  },
  {
    label: 'Food',
    emojis: ['🍕','☕','🍺','🎂','🍎','🍓','🍔','🌮','🍜','🍣','🍦','🥂'],
  },
]

const PICKER_KEYFRAMES = `
@keyframes chatbot-picker-slide {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
}
`

// ── InputArea ─────────────────────────────────────────────────────────────────

export default function InputArea({ onSend, disabled }: Props) {
  const [text, setText]           = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [focused, setFocused]     = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // Persist cursor position across focus changes
  const cursorRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 })

  const { config } = useChatStore()
  const isDark     = config?.theme === 'dark'
  const brandColor = config?.brand_color || '#6366f1'

  const LIGHT_BG   = '#F6F6F7'
  const bg         = isDark ? '#18181b' : '#ffffff'
  const inputBg    = isDark ? '#27272a' : LIGHT_BG
  const border     = isDark ? '#3f3f46' : '#e2e8f0'
  const textColor  = isDark ? '#f4f4f5' : '#0f172a'
  const borderTop  = isDark ? '#27272a' : '#e2e8f0'
  const iconColor  = isDark ? '#71717a' : '#94a3b8'
  const pickerBg   = isDark ? '#1c1c1f' : '#ffffff'
  const pickerBdr  = isDark ? '#3f3f46' : '#e2e8f0'
  const labelColor = isDark ? '#71717a' : '#94a3b8'
  const hoverBg    = isDark ? '#3f3f46' : '#f1f5f9'

  // Auto-resize textarea height
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 110) + 'px'
  }, [text])

  const saveCursor = () => {
    const el = textareaRef.current
    if (!el) return
    cursorRef.current = { start: el.selectionStart, end: el.selectionEnd }
  }

  const insertEmoji = (emoji: string) => {
    const { start, end } = cursorRef.current
    const chars   = [...emoji].length
    const newText = text.slice(0, start) + emoji + text.slice(end)
    const cursor  = start + chars
    cursorRef.current = { start: cursor, end: cursor }
    setText(newText)
    setShowEmoji(false)
    setTimeout(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(cursor, cursor)
    }, 0)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
    if (e.key === 'Escape') setShowEmoji(false)
  }

  const submit = () => {
    if (!text.trim() || disabled) return
    onSend(text.trim())
    setText('')
    setShowEmoji(false)
    cursorRef.current = { start: 0, end: 0 }
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const canSend = !!text.trim() && !disabled

  return (
    <>
      <style>{PICKER_KEYFRAMES}</style>

      {/* Fixed backdrop — closes picker when clicking anywhere outside */}
      {showEmoji && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 40 }}
          onClick={() => setShowEmoji(false)}
        />
      )}

      <div style={{
        borderTop: `1px solid ${borderTop}`,
        background: bg,
        flexShrink: 0,
        position: 'relative',
        zIndex: 50,        // sit above the fixed backdrop
      }}>
        {/* ── Emoji picker — in-flow above input row ── */}
        {showEmoji && (
          <div style={{
            background: pickerBg,
            borderTop: `1px solid ${pickerBdr}`,
            maxHeight: 220,
            overflowY: 'auto',
            padding: '10px 12px 8px',
            animation: 'chatbot-picker-slide 0.16s ease both',
            scrollbarWidth: 'thin',
            scrollbarColor: isDark ? '#3f3f46 transparent' : '#cbd5e1 transparent',
          }}>
            {EMOJI_CATEGORIES.map((cat) => (
              <div key={cat.label} style={{ marginBottom: 8 }}>
                <div style={{
                  fontSize: 10, fontWeight: 600, color: labelColor,
                  marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em',
                }}>
                  {cat.label}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {cat.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => insertEmoji(emoji)}
                      title={emoji}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        fontSize: 20, padding: '3px 5px', borderRadius: 6,
                        lineHeight: 1, transition: 'background 0.1s, transform 0.1s',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = hoverBg
                        e.currentTarget.style.transform  = 'scale(1.25)'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'none'
                        e.currentTarget.style.transform  = 'scale(1)'
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Unified input row ── */}
        <div style={{ padding: '10px 12px 6px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 2,
            border: `1.5px solid ${focused ? brandColor : border}`,
            borderRadius: 14,
            background: inputBg,
            boxShadow: focused ? `0 0 0 3px ${brandColor}22` : 'none',
            transition: 'border-color 0.15s, box-shadow 0.15s',
            padding: '3px 3px 3px 4px',
          }}>

            {/* Emoji toggle — onMouseDown prevents textarea blur */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()   // keep textarea focused
                saveCursor()
                setShowEmoji((v) => !v)
              }}
              title="Emoji"
              style={{
                background: showEmoji ? (isDark ? '#3f3f46' : '#e8e8ea') : 'none',
                border: 'none', cursor: 'pointer',
                fontSize: 18, width: 32, height: 32, borderRadius: 9,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'background 0.15s',
                color: iconColor, alignSelf: 'flex-end', marginBottom: 1,
              }}
              onMouseEnter={e => (e.currentTarget.style.background = isDark ? '#3f3f46' : '#e8e8ea')}
              onMouseLeave={e => { if (!showEmoji) e.currentTarget.style.background = 'none' }}
            >
              😊
            </button>

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                cursorRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }
              }}
              onSelect={saveCursor}
              onKeyUp={saveCursor}
              onKeyDown={handleKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => { setFocused(false); saveCursor() }}
              disabled={disabled}
              placeholder="Type a message…"
              rows={1}
              style={{
                flex: 1, resize: 'none', border: 'none', outline: 'none',
                background: 'transparent', color: textColor,
                fontSize: 14, lineHeight: 1.5, fontFamily: 'inherit',
                padding: '7px 6px', boxSizing: 'border-box',
                overflow: 'hidden', maxHeight: 110,
              }}
            />

            {/* Send button */}
            <button
              onClick={submit}
              disabled={!canSend}
              style={{
                width: 34, height: 34, borderRadius: 10, border: 'none',
                background: canSend
                  ? `linear-gradient(135deg, ${brandColor}, ${brandColor}cc)`
                  : isDark ? '#3f3f46' : '#e2e8f0',
                color: canSend ? '#fff' : isDark ? '#52525b' : '#94a3b8',
                cursor: canSend ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'all 0.15s',
                boxShadow: canSend ? `0 2px 8px ${brandColor}44` : 'none',
                fontSize: 14, alignSelf: 'flex-end', marginBottom: 1,
              }}
              onMouseEnter={e => { if (canSend) e.currentTarget.style.transform = 'scale(1.08)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}
            >
              ➤
            </button>
          </div>

          {/* Hint */}
          <div style={{
            textAlign: 'center', fontSize: 10, marginTop: 5,
            color: isDark ? '#3f3f46' : '#c8c8cc',
            userSelect: 'none',
          }}>
            Enter to send · Shift+Enter for new line
          </div>
        </div>
      </div>
    </>
  )
}
