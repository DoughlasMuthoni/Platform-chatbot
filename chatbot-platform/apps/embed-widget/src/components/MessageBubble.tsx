import { useState } from 'react'
import { useChatStore } from '../store/chatStore'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: any[]
  timestamp: number
}

interface Props {
  message: Message
  brandColor: string
}

// ── Lightweight markdown renderer ─────────────────────────────────────────────

function parseInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  let i = 0
  let buf = ''
  let keyIdx = 0

  const flush = () => { if (buf) { nodes.push(buf); buf = '' } }

  while (i < text.length) {
    // Bold: **text**
    if (text.startsWith('**', i)) {
      const end = text.indexOf('**', i + 2)
      if (end !== -1) {
        flush()
        nodes.push(<strong key={keyIdx++} style={{ fontWeight: 700 }}>{text.slice(i + 2, end)}</strong>)
        i = end + 2; continue
      }
    }
    // Italic: *text* (not **)
    if (text[i] === '*' && text[i + 1] !== '*') {
      const end = text.indexOf('*', i + 1)
      if (end !== -1 && text[end + 1] !== '*') {
        flush()
        nodes.push(<em key={keyIdx++}>{text.slice(i + 1, end)}</em>)
        i = end + 1; continue
      }
    }
    // Inline code: `code`
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1)
      if (end !== -1) {
        flush()
        nodes.push(
          <code key={keyIdx++} style={{
            background: 'rgba(0,0,0,0.12)',
            borderRadius: 4,
            padding: '1px 5px',
            fontSize: '0.88em',
            fontFamily: 'monospace',
          }}>
            {text.slice(i + 1, end)}
          </code>
        )
        i = end + 1; continue
      }
    }
    buf += text[i]
    i++
  }
  flush()
  return nodes
}

function MarkdownContent({ text, isDark, brandColor }: { text: string; isDark: boolean; brandColor: string }) {
  const codeBg  = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
  const codeBorder = isDark ? '#3f3f46' : '#e2e8f0'
  const listColor = isDark ? '#a1a1aa' : '#64748b'

  const nodes: React.ReactNode[] = []
  let keyIdx = 0

  // Split off fenced code blocks first
  const segments = text.split(/(```[\s\S]*?```)/g)

  for (const seg of segments) {
    if (seg.startsWith('```')) {
      // Strip opening fence + optional lang tag + closing fence
      const inner = seg.replace(/^```[^\n]*\n?/, '').replace(/```$/, '').trimEnd()
      nodes.push(
        <pre key={keyIdx++} style={{
          background: codeBg,
          border: `1px solid ${codeBorder}`,
          borderRadius: 8,
          padding: '10px 12px',
          overflowX: 'auto',
          margin: '6px 0',
          fontFamily: 'monospace',
          fontSize: 12.5,
          lineHeight: 1.6,
          whiteSpace: 'pre',
        }}>
          <code>{inner}</code>
        </pre>
      )
      continue
    }

    // Line-by-line block parsing
    const lines = seg.split('\n')
    let ulItems: React.ReactNode[] = []
    let olItems: React.ReactNode[] = []
    let pLines: React.ReactNode[] = []  // collect consecutive paragraph lines

    const flushUl = () => {
      if (!ulItems.length) return
      nodes.push(
        <ul key={keyIdx++} style={{ margin: '4px 0 4px 4px', paddingLeft: 16, color: 'inherit' }}>
          {ulItems}
        </ul>
      )
      ulItems = []
    }
    const flushOl = () => {
      if (!olItems.length) return
      nodes.push(
        <ol key={keyIdx++} style={{ margin: '4px 0 4px 4px', paddingLeft: 18, color: 'inherit' }}>
          {olItems}
        </ol>
      )
      olItems = []
    }
    const flushP = () => {
      if (!pLines.length) return
      nodes.push(
        <p key={keyIdx++} style={{ margin: '3px 0', lineHeight: 1.6 }}>
          {pLines.map((l, i) => i < pLines.length - 1 ? [l, <br key={i} />] : l)}
        </p>
      )
      pLines = []
    }

    for (const line of lines) {
      // H1
      if (/^# /.test(line)) {
        flushUl(); flushOl(); flushP()
        nodes.push(
          <p key={keyIdx++} style={{ margin: '6px 0 3px', fontWeight: 700, fontSize: '1.05em', lineHeight: 1.4 }}>
            {parseInline(line.slice(2))}
          </p>
        )
      // H2
      } else if (/^## /.test(line)) {
        flushUl(); flushOl(); flushP()
        nodes.push(
          <p key={keyIdx++} style={{ margin: '5px 0 2px', fontWeight: 700, fontSize: '0.97em', lineHeight: 1.4 }}>
            {parseInline(line.slice(3))}
          </p>
        )
      // Unordered list
      } else if (/^[-*•] /.test(line)) {
        flushOl(); flushP()
        ulItems.push(
          <li key={keyIdx++} style={{ marginBottom: 2, lineHeight: 1.55 }}>
            {parseInline(line.replace(/^[-*•] /, ''))}
          </li>
        )
      // Ordered list
      } else if (/^\d+\. /.test(line)) {
        flushUl(); flushP()
        olItems.push(
          <li key={keyIdx++} style={{ marginBottom: 2, lineHeight: 1.55 }}>
            {parseInline(line.replace(/^\d+\. /, ''))}
          </li>
        )
      // Horizontal rule
      } else if (/^---+$/.test(line.trim())) {
        flushUl(); flushOl(); flushP()
        nodes.push(<hr key={keyIdx++} style={{ border: 'none', borderTop: `1px solid ${codeBorder}`, margin: '8px 0' }} />)
      // Empty line → flush paragraphs
      } else if (line.trim() === '') {
        flushUl(); flushOl(); flushP()
      // Regular text
      } else {
        flushUl(); flushOl()
        pLines.push(parseInline(line) as React.ReactNode)
      }
    }

    flushUl(); flushOl(); flushP()
  }

  return <div style={{ fontSize: 14, lineHeight: 1.6 }}>{nodes}</div>
}

// ── Timestamp formatter ───────────────────────────────────────────────────────

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(sameDay ? {} : { month: 'short', day: 'numeric' }),
  })
}

// ── Copy button ───────────────────────────────────────────────────────────────

const COPY_KEYFRAMES = `
@keyframes chatbot-copyfade { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
`

function CopyButton({ text, isDark }: { text: string; isDark: boolean }) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={copy}
      title="Copy message"
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '2px 5px',
        borderRadius: 6,
        fontSize: 11,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        color: copied
          ? '#22c55e'
          : isDark ? '#52525b' : '#94a3b8',
        transition: 'color 0.15s',
        animation: 'chatbot-copyfade 0.15s ease',
      }}
    >
      {copied ? '✓ Copied' : '⎘ Copy'}
    </button>
  )
}

// ── MessageBubble ─────────────────────────────────────────────────────────────

export default function MessageBubble({ message, brandColor }: Props) {
  const { config } = useChatStore()
  const isUser = message.role === 'user'
  const isDark = config?.theme === 'dark'

  const botBg    = isDark ? '#27272a' : '#EBEBED'
  const botText  = isDark ? '#e4e4e7' : '#1e293b'
  const metaColor = isDark ? '#52525b' : '#94a3b8'

  return (
    <>
      <style>{COPY_KEYFRAMES}</style>
      <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', gap: 8, alignItems: 'flex-end' }}>

        {/* Bot avatar */}
        {!isUser && (
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            background: `linear-gradient(135deg, ${brandColor}33, ${brandColor}55)`,
            border: `2px solid ${brandColor}44`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, flexShrink: 0, marginBottom: 18,
          }}>
            🤖
          </div>
        )}

        <div style={{
          maxWidth: '78%',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          alignItems: isUser ? 'flex-end' : 'flex-start',
        }}>
          {/* Bubble */}
          <div style={{
            padding: isUser ? '9px 14px' : '10px 14px',
            borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
            background: isUser
              ? `linear-gradient(135deg, ${brandColor}, ${brandColor}cc)`
              : botBg,
            color: isUser ? '#ffffff' : botText,
            fontSize: 14,
            lineHeight: 1.6,
            wordBreak: 'break-word',
            boxShadow: isUser
              ? `0 2px 8px ${brandColor}44`
              : isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)',
          }}>
            {message.content
              ? (isUser
                  ? <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>
                  : <MarkdownContent text={message.content} isDark={isDark} brandColor={brandColor} />
                )
              : <span style={{ opacity: 0.5, fontStyle: 'italic' }}>…</span>
            }
          </div>

          {/* Meta row: timestamp + copy + citations */}
          {message.content && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexDirection: isUser ? 'row-reverse' : 'row',
              flexWrap: 'wrap',
            }}>
              <span style={{ fontSize: 10, color: metaColor }}>
                {fmtTime(message.timestamp)}
              </span>

              {!isUser && message.citations && message.citations.length > 0 && (
                <span style={{ fontSize: 10, color: metaColor }}>
                  📎 {message.citations.length} source{message.citations.length !== 1 ? 's' : ''}
                </span>
              )}

              <CopyButton text={message.content} isDark={isDark} />
            </div>
          )}
        </div>

        {/* User avatar */}
        {isUser && (
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            background: isDark ? '#3f3f46' : '#e2e8f0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, flexShrink: 0, marginBottom: 18,
            color: isDark ? '#a1a1aa' : '#64748b',
          }}>
            👤
          </div>
        )}
      </div>
    </>
  )
}
