import { useEffect, useRef, useState } from 'react'
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, X } from 'lucide-react'

const welcomeMessage = {
  role: 'assistant',
  content: 'Hi! I’m Sophie AI. Ask me about Sophie’s skills, projects, education, or services.',
}

function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([welcomeMessage])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  async function sendMessage(event) {
    event.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    const nextMessages = [...messages, { role: 'user', content: text }]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Sophie AI is unavailable right now.')
      if (typeof result.reply !== 'string' || !result.reply.trim()) {
        throw new Error('Sophie AI could not prepare a reply. Please try again.')
      }
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }])
    } catch (requestError) {
      console.error('Sophie AI request failed.', requestError)
      setInput((current) => current || text)
      setError(requestError.message || 'I couldn’t send that just now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-widget">
      {isOpen && (
        <section className="chat-panel" aria-label="Sophie AI chat">
          <div className="chat-header">
            <span className="chat-avatar"><Sparkles size={18} /></span>
            <div className="chat-heading">
              <strong>Sophie AI</strong>
              <span><i /> Here to help</span>
            </div>
            <button type="button" className="chat-close" onClick={() => setIsOpen(false)} aria-label="Close chat">
              <X size={18} />
            </button>
          </div>
          <div className="chat-messages" aria-live="polite" aria-busy={loading}>
            {messages.map((message, index) => (
              <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>
                {message.role === 'assistant' && <Bot size={15} aria-hidden="true" />}
                <p>{message.content}</p>
              </div>
            ))}
            {loading && (
              <div className="chat-message assistant chat-loading" role="status">
                <LoaderCircle size={16} className="spin" /> Sophie AI is thinking…
              </div>
            )}
            {error && <p className="chat-error" role="alert">{error}</p>}
            <div ref={messagesEndRef} />
          </div>
          <form className="chat-form" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="chat-input">Your message</label>
            <input
              id="chat-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask me anything…"
              maxLength={1000}
              disabled={loading}
            />
            <button type="submit" disabled={!input.trim() || loading} aria-label="Send message">
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        className={`chat-launcher ${isOpen ? 'is-open' : ''}`}
        aria-label={isOpen ? 'Close Sophie AI chat' : 'Open Sophie AI chat'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((value) => !value)}
      >
        {isOpen ? <X size={23} /> : <MessageCircle size={23} />}
        {!isOpen && <span className="chat-launcher-label">Ask Sophie AI</span>}
      </button>
    </div>
  )
}

export default ChatWidget
