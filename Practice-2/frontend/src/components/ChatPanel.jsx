import { useState, useRef, useEffect } from 'react'
import { api } from '../api'
import { Sparkles, ArrowUp, Plus, Settings, MoreHorizontal, X, Copy, Check, Zap, FileCode, Bot, User } from 'lucide-react'

const fmt = d =>
  d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

const WELCOME = {
  id: 'w',
  role: 'ai',
  text: "Hi! I'm your AI coding assistant. Describe what to build or modify in your project.",
  time: fmt(new Date())
}

const QUICK_PROMPTS = [
  '🎨 Add dark mode toggle',
  '⚡ Improve app styling',
  '📦 Create a new component',
  '🐞 Fix layout bugs'
]

// Simple markdown renderer for AI messages
function FormattedMessage({ text }) {
  const [copiedIdx, setCopiedIdx] = useState(null)

  const copyCode = (code, i) => {
    navigator.clipboard.writeText(code)
    setCopiedIdx(i)
    setTimeout(() => setCopiedIdx(null), 2000)
  }

  const parts = (text || '').split(/(```[\s\S]*?```)/g)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstNl = part.indexOf('\n')
          const lang = firstNl !== -1 ? part.slice(3, firstNl).trim() : ''
          const code = firstNl !== -1 ? part.slice(firstNl + 1, -3) : part.slice(3, -3)
          return (
            <div key={idx} style={{ borderRadius: 6, overflow: 'hidden', border: '1px solid #2d2d2d', background: '#1e1e1e' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 10px', background: '#252526', borderBottom: '1px solid #2d2d2d' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6e7681', textTransform: 'uppercase' }}>{lang || 'code'}</span>
                <button
                  onClick={() => copyCode(code, idx)}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: '#6e7681', cursor: 'pointer', fontSize: 11, padding: '2px 6px', borderRadius: 4 }}
                >
                  {copiedIdx === idx ? <Check size={11} color='#4ec9b0' /> : <Copy size={11} />}
                  {copiedIdx === idx ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre style={{ margin: 0, padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.55, color: '#9cdcfe', overflowX: 'auto', whiteSpace: 'pre' }}>
                <code>{code}</code>
              </pre>
            </div>
          )
        }

        // Inline bold + backtick
        const inlineParts = part.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
        return (
          <span key={idx} style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--t0)', wordBreak: 'break-word' }}>
            {inlineParts.map((sub, si) => {
              if (sub.startsWith('`') && sub.endsWith('`'))
                return <code key={si} style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '1px 5px', color: '#ce9178' }}>{sub.slice(1, -1)}</code>
              if (sub.startsWith('**') && sub.endsWith('**'))
                return <strong key={si} style={{ fontWeight: 600, color: 'var(--t0)' }}>{sub.slice(2, -2)}</strong>
              return sub
            })}
          </span>
        )
      })}
    </div>
  )
}

export default function ChatPanel({ sandboxId, activeFile, width, onClose }) {
  const [msgs, setMsgs] = useState([WELCOME])
  const [val, setVal] = useState('')
  const [busy, setBusy] = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  const bottomRef = useRef(null)
  const taRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, busy])

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'
  }, [val])

  const clearChat = () => setMsgs([WELCOME])

  const send = async (customText) => {
    const text = (customText || val).trim()
    if (!text || busy || !sandboxId) return

    const userMsg = { id: Date.now(), role: 'user', text, time: fmt(new Date()) }
    setMsgs(p => [...p, userMsg])
    if (!customText) setVal('')
    setBusy(true)

    const statusId = Date.now() + 1
    setMsgs(p => [
      ...p,
      { id: statusId, role: 'ai', text: 'Thinking...', time: fmt(new Date()), status: true }
    ])

    try {
      const baseUrl = api.defaults.baseURL.endsWith('/')
        ? api.defaults.baseURL.slice(0, -1)
        : api.defaults.baseURL
      const res = await fetch(`${baseUrl}/api/ai/invoke`, {
        method: 'POST',
        headers: { ...api.defaults.headers.common, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, projectId: sandboxId })
      })

      if (!res.body) throw new Error('No response body')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullResponse = ''
      let statusText = 'Processing request...'
      let isFinalReceived = false

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop()

        for (const part of parts) {
          const line = part.trim()
          if (!line.startsWith('data:')) continue
          const raw = line.slice(5).trim()
          if (!raw) continue

          if (typeof parsed === 'string') {
            statusText = parsed
          } else if (typeof parsed === 'object' && parsed !== null) {
            if (parsed.type === 'final' || parsed.content) {
              fullResponse = typeof parsed.content === 'string' ? parsed.content : JSON.stringify(parsed.content)
              isFinalReceived = true
            } else if (parsed.action) {
              statusText = `⚡ ${parsed.action}`
            } else if (parsed.message) {
              statusText = parsed.message
            } else {
              statusText = 'Working...'
            }
          }

          setMsgs(p => p.map(m => m.id === statusId
            ? { ...m, text: isFinalReceived ? fullResponse : statusText, status: !isFinalReceived }
            : m
          ))
        }
      }

      if (!isFinalReceived) {
        setMsgs(p => p.map(m => m.id === statusId
          ? { ...m, text: fullResponse || statusText || 'Done!', status: false }
          : m
        ))
      }
    } catch (e) {
      setMsgs(p => p.map(m => m.id === statusId
        ? { ...m, text: `Error: ${e.message}`, error: true, status: false }
        : m
      ))
    } finally {
      setBusy(false)
    }
  }

  const onKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const activeFileName = activeFile ? activeFile.split('/').pop() : 'App.jsx'

  return (
    <div className='chat-panel' style={{ width, minWidth: width, maxWidth: width, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Header */}
      <div className='chat-head'>
        <div className='chat-head-tabs'>
          <button className={`chat-tab-btn ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>Chat</button>
          <button className={`chat-tab-btn ${activeTab === 'sessions' ? 'active' : ''}`} onClick={() => setActiveTab('sessions')}>Sessions</button>
        </div>
        <div className='chat-head-actions'>
          <button className='vsc-icon-btn' onClick={clearChat} title='New Chat'><Plus size={14} /></button>
          <button className='vsc-icon-btn' title='Settings'><Settings size={13} /></button>
          <button className='vsc-icon-btn' title='More'><MoreHorizontal size={13} /></button>
          {onClose && <button className='vsc-icon-btn' onClick={onClose} title='Close'><X size={13} /></button>}
        </div>
      </div>

      {/* Messages */}
      <div className='chat-msgs'>
        {msgs.map(m => {
          const isUser = m.role === 'user'
          return (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', gap: 3 }}>
              {/* Who + time */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 4px' }}>
                {!isUser && (
                  <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'linear-gradient(135deg,#0078d4,#005a9e)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Bot size={9} color='white' />
                  </div>
                )}
                <span style={{ fontSize: 11, fontWeight: 600, color: isUser ? 'var(--vsc-cyan)' : 'var(--vsc-blue)', letterSpacing: '0.02em' }}>
                  {isUser ? 'You' : 'AI Assistant'}
                </span>
                <span style={{ fontSize: 10, color: 'var(--t3)', marginLeft: 2 }}>{m.time}</span>
                {!isUser && m.status && (
                  <span style={{ fontSize: 10, color: 'var(--vsc-yellow)', fontStyle: 'italic' }}>Generating...</span>
                )}
              </div>

              {/* Action / Status text (No bubble, just text + spinner + typing dots) */}
              {(!isUser && m.status) && (
                <div style={{ padding: '2px 8px 2px 26px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ color: 'var(--t2)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className='spin-sm' style={{ width: 10, height: 10, borderTopColor: 'var(--vsc-blue)' }} />
                    <span style={{ fontStyle: 'italic' }}>{m.text}</span>
                  </div>
                  <div style={{ padding: '8px 14px', background: 'var(--vsc-input-bg)', border: '1px solid var(--vsc-input-border)', borderRadius: '2px 12px 12px 12px', width: 'fit-content' }}>
                    <div className='typing-dots'>
                      <div className='typing-dot' />
                      <div className='typing-dot' />
                      <div className='typing-dot' />
                    </div>
                  </div>
                </div>
              )}

              {/* Text Bubble (Only if user OR completed AI message OR error) */}
              {(isUser || (!m.status && !m.error) || m.error) && (
                <div style={{
                  maxWidth: '90%',
                  padding: '8px 12px',
                  borderRadius: isUser ? '12px 2px 12px 12px' : '2px 12px 12px 12px',
                  background: isUser
                    ? 'rgba(0, 122, 204, 0.15)'
                    : m.error ? 'rgba(244, 67, 54, 0.08)' : 'var(--vsc-input-bg)',
                  border: isUser
                    ? '1px solid rgba(0, 122, 204, 0.35)'
                    : m.error ? '1px solid rgba(244, 67, 54, 0.3)' : '1px solid var(--vsc-input-border)',
                  color: m.error ? 'var(--vsc-red)' : 'var(--t0)',
                  fontSize: 13,
                  lineHeight: 1.6,
                  wordBreak: 'break-word',
                  marginLeft: isUser ? 0 : 22
                }}>
                  {isUser
                    ? <span style={{ color: 'var(--t0)' }}>{m.text}</span>
                    : m.error
                      ? m.text
                      : <FormattedMessage text={m.text} />
                  }
                </div>
              )}
            </div>
          )
        })}

        <div ref={bottomRef} />
      </div>

      {/* Quick prompts — only on fresh chat */}
      {msgs.length <= 2 && !busy && (
        <div className='chat-suggestions'>
          <span className='suggestions-label'><Zap size={10} /> Quick Actions</span>
          <div className='suggestions-list'>
            {QUICK_PROMPTS.map((p, i) => (
              <button key={i} className='suggestion-btn' onClick={() => send(p)} disabled={!sandboxId || busy}>{p}</button>
            ))}
          </div>
        </div>
      )}

      {/* Tip */}
      <div className='vsc-tip-banner'>
        <strong>Tip:</strong> Try describing what to build — the AI reads your files and edits them live.
      </div>

      {/* Input */}
      <div className='chat-input-area'>
        <div className='chat-context-bar'>
          <div className='context-chip'>
            <Plus size={10} /><FileCode size={10} /><span>{activeFileName}</span>
          </div>
        </div>
        <div className='chat-input-box'>
          <textarea
            ref={taRef}
            className='chat-ta'
            value={val}
            onChange={e => setVal(e.target.value)}
            onKeyDown={onKey}
            placeholder={sandboxId ? 'Describe what to build...' : 'Start a sandbox to enable chat'}
            disabled={!sandboxId || busy}
            rows={1}
          />
          <div className='chat-input-controls'>
            <button className='chat-agent-btn' title='Agent mode'>
              <Plus size={10} /> Agent <span>Auto</span>
            </button>
            <button
              className='chat-send'
              onClick={() => send()}
              disabled={!sandboxId || busy || !val.trim()}
              title='Send (Enter)'
            >
              {busy
                ? <div className='spin-sm' style={{ width: 12, height: 12 }} />
                : <ArrowUp size={13} />
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
