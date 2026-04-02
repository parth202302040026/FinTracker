'use client'
import { useState, useRef, useEffect } from 'react'

const SUGGESTIONS = [
  'Where am I spending the most?',
  "What's my savings rate?",
  'Give me a budget plan',
  'How can I save more?',
  'Analyze my spending habits',
  'What should I invest in?',
]

interface Message { role: 'user'|'assistant'; content: string }

function RenderMarkdown({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        const isListItem = line.startsWith('- ') || line.match(/^\d+\./)
        return (
          <p key={i} className={`text-sm leading-relaxed ${isListItem ? 'flex gap-1.5 items-start' : ''}`}>
            {isListItem && <span className="mt-1 shrink-0" style={{color:'var(--accent)'}}>•</span>}
            <span>
              {parts.map((p, j) => p.startsWith('**') && p.endsWith('**')
                ? <strong key={j} className="font-semibold text-white">{p.slice(2,-2)}</strong>
                : p.replace(/^- /,'')
              )}
            </span>
          </p>
        )
      })}
    </div>
  )
}

export default function AIAdvisorClient({ user, transactions, stats, totalBalance }: any) {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: `Hi ${user?.firstName || 'there'}! 👋 I'm **Finn**, your AI financial advisor.\n\nI have access to your real transaction data — ${transactions.length} transactions analyzed. I can help with:\n- **Spending analysis** — where your money goes\n- **Savings advice** — how to save more\n- **Budget planning** — personalized limits\n- **Investment suggestions** — based on your surplus\n\nWhat would you like to know?`
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, streaming])

  const send = async (text?: string) => {
    const content = text || input.trim()
    if (!content || loading) return
    const userMsg: Message = { role: 'user', content }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setStreaming('')

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          financialData: {
            transactions,
            totalBalance,
            userName: user?.firstName || '',
            totalIncome: stats.totalIncome,
            totalSpent: stats.totalSpent,
          }
        })
      })
      const d = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: d.reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }])
    } finally {
      setLoading(false)
      setStreaming('')
    }
  }

  const hasData = transactions.length > 0

  return (
    <div className="flex flex-col h-full max-h-screen" style={{maxHeight:'calc(100vh - 64px)'}}>
      {/* Header */}
      <div className="p-6 pb-4 flex items-center justify-between flex-wrap gap-3" style={{borderBottom:'1px solid var(--border)'}}>
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl flex items-center justify-center text-xl" style={{background:'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.2))'}}>✦</div>
          <div>
            <h1 className="text-lg font-black text-white">Finn AI Advisor</h1>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-green-400 animate-pulse" />
              <p className="text-xs" style={{color:'var(--text-secondary)'}}>
                {hasData ? `Analyzing ${transactions.length} transactions` : 'No data — upload a statement first'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        {hasData && (
          <div className="flex gap-3 text-xs">
            {[
              {label:'Income',val:`₹${stats.totalIncome.toLocaleString('en-IN',{maximumFractionDigits:0})}`,color:'#34d399'},
              {label:'Spent',val:`₹${stats.totalSpent.toLocaleString('en-IN',{maximumFractionDigits:0})}`,color:'#f87171'},
              {label:'Savings',val:`${Math.max(0,stats.savingsRate).toFixed(1)}%`,color:'#818cf8'},
            ].map(s=>(
              <div key={s.label} className="px-3 py-2 rounded-xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
                <p style={{color:'var(--text-muted)'}}>{s.label}</p>
                <p className="font-bold" style={{color:s.color}}>{s.val}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 custom-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role==='user'?'flex-row-reverse':''}`}>
            {msg.role==='assistant' && (
              <div className="size-8 rounded-xl flex items-center justify-center text-sm shrink-0 mt-0.5"
                style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>✦</div>
            )}
            <div className={msg.role==='user' ? 'chat-bubble-user' : 'chat-bubble-ai'} style={{color: msg.role==='user' ? 'white' : 'var(--text-secondary)'}}>
              {msg.role==='user' ? (
                <p className="text-sm">{msg.content}</p>
              ) : (
                <RenderMarkdown text={msg.content} />
              )}
            </div>
          </div>
        ))}

        {/* Loading */}
        {loading && (
          <div className="flex gap-3">
            <div className="size-8 rounded-xl flex items-center justify-center text-sm shrink-0" style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>✦</div>
            <div className="chat-bubble-ai">
              <div className="flex gap-1.5 items-center h-5">
                {[0,1,2].map(i=>(
                  <span key={i} className="size-1.5 rounded-full bg-indigo-400 animate-bounce" style={{animationDelay:`${i*0.15}s`}} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggestions — show when conversation is short */}
      {messages.length <= 2 && !loading && (
        <div className="px-6 pb-3">
          <p className="text-xs mb-2" style={{color:'var(--text-muted)'}}>Suggested questions</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)}
                className="text-xs px-3 py-2 rounded-xl transition-all hover:scale-[1.02]"
                style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-secondary)'}}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 pt-2" style={{borderTop:'1px solid var(--border)'}}>
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
          <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&send()}
            placeholder="Ask about your finances..."
            disabled={loading}
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none" />
          <button onClick={()=>send()} disabled={loading||!input.trim()}
            className="size-8 rounded-xl flex items-center justify-center text-white transition-all disabled:opacity-40 hover:opacity-90"
            style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>↑</button>
        </div>
        <p className="text-xs text-center mt-2" style={{color:'var(--text-muted)'}}>
          Powered by {process.env.NEXT_PUBLIC_GEMINI_ENABLED==='true'?'Gemini AI':'Finn AI'} · Analyzes your real transaction data
        </p>
      </div>
    </div>
  )
}
