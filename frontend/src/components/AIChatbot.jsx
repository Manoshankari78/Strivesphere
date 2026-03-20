import { useState, useRef, useEffect } from 'react'
import { sendChatMessage } from '../services/api'

export default function AIChatbot({ projectId }) {
  const [open, setOpen]       = useState(false)
  const [input, setInput]     = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([{
    role: 'assistant',
    text: "Hi! I'm StriveSphere AI. I can help with task planning, deadline risks, priority suggestions, and project insights. Try: \"Which tasks are at risk?\"",
  }])
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const query = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: query }])
    setLoading(true)

    try {
      const { data } = await sendChatMessage({ query, project_id: projectId })
      setMessages(prev => [...prev, { role: 'assistant', text: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, AI is temporarily unavailable.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button className="ai-fab" onClick={() => setOpen(o => !o)} title="AI Assistant">
        <i className={`fas ${open ? 'fa-times' : 'fa-robot'}`}></i>
      </button>

      {open && (
        <div className="chatbot-window">
          <div className="chat-header">
            <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fas fa-robot" style={{ color: 'var(--primary)' }}></i>
              StriveSphere AI
            </span>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--light-gray)', fontSize: '1.3rem', cursor: 'pointer' }}>&times;</button>
          </div>

          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                <div className="chat-bubble" style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              </div>
            ))}
            {loading && (
              <div className="chat-msg assistant">
                <div className="chat-bubble" style={{ color: 'var(--light-gray)' }}>
                  <i className="fas fa-spinner fa-spin"></i> Thinking…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="chat-input-row">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask about your project…"
              disabled={loading}
            />
            <button className="btn btn-primary btn-sm" onClick={handleSend} disabled={loading}>
              <i className="fas fa-paper-plane"></i>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
