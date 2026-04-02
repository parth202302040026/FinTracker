'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn, signUp } from '@/lib/actions/user.actions'

export default function AuthForm({ type }: { type: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const timedOut = searchParams.get('reason') === 'timeout'
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', password:'' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [attempts, setAttempts] = useState(0)
  const [locked, setLocked] = useState(false)
  const [lockSecs, setLockSecs] = useState(0)

  const lockout = () => {
    setLocked(true); let s=300; setLockSecs(s)
    const t = setInterval(()=>{ s--; setLockSecs(s); if(s<=0){clearInterval(t);setLocked(false);setAttempts(0)} }, 1000)
  }

  const handle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (locked) return
    setLoading(true); setError('')
    try {
      if (type === 'sign-up') {
        const user = await signUp({ email:form.email, password:form.password, firstName:form.firstName, lastName:form.lastName })
        if (user) router.push('/')
        else setError('Sign up failed. Please try again.')
      } else {
        const user = await signIn({ email:form.email, password:form.password })
        if (user) { setAttempts(0); router.push('/') }
        else {
          const n=attempts+1; setAttempts(n)
          if (n>=5) { lockout(); setError('Too many attempts. Account locked for 5 minutes.') }
          else setError(`Invalid credentials. ${5-n} attempt${5-n!==1?'s':''} remaining.`)
        }
      }
    } catch {
      const n=attempts+1; setAttempts(n)
      if(n>=5){lockout();setError('Too many attempts. Locked for 5 minutes.')}
      else setError(`Failed. ${5-n} attempts remaining.`)
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-page">
      {/* Left — Form */}
      <div className="auth-form-side">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-2">
          <div className="size-10 rounded-xl flex items-center justify-center text-white font-black text-xl" style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>F</div>
          <span className="text-xl font-bold text-white tracking-tight">Fintracker</span>
        </div>

        <div>
          <h1 className="text-3xl font-black text-white mb-2">
            {type==='sign-in' ? 'Welcome back' : 'Get started'}
          </h1>
          <p className="text-sm" style={{color:'var(--text-secondary)'}}>
            {type==='sign-in' ? 'Sign in to your account' : 'Create your free account'}
          </p>
        </div>

        {/* Alerts */}
        {timedOut && (
          <div className="flex gap-3 p-4 rounded-xl border" style={{background:'rgba(245,158,11,0.08)',borderColor:'rgba(245,158,11,0.3)'}}>
            <span>⏱️</span><p className="text-sm" style={{color:'#fbbf24'}}>Session expired. Please sign in again.</p>
          </div>
        )}
        {locked && (
          <div className="flex gap-3 p-4 rounded-xl border" style={{background:'rgba(239,68,68,0.08)',borderColor:'rgba(239,68,68,0.3)'}}>
            <span>🔒</span>
            <div><p className="text-sm font-semibold" style={{color:'#f87171'}}>Account locked</p>
            <p className="text-xs mt-0.5" style={{color:'#fca5a5'}}>Unlocks in {Math.floor(lockSecs/60)}:{(lockSecs%60).toString().padStart(2,'0')}</p></div>
          </div>
        )}
        {attempts>0 && attempts<5 && !locked && (
          <div className="flex gap-2 p-3 rounded-xl border text-sm" style={{background:'rgba(245,158,11,0.06)',borderColor:'rgba(245,158,11,0.25)',color:'#fbbf24'}}>
            ⚠️ {attempts}/5 failed attempts · {5-attempts} remaining
          </div>
        )}

        <form onSubmit={handle} className="flex flex-col gap-4">
          {type==='sign-up' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-secondary)'}}>First Name</label>
                <input value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} placeholder="Rahul" required className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-secondary)'}}>Last Name</label>
                <input value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))} placeholder="Sharma" required className="input-field" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-secondary)'}}>Email</label>
            <input type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="rahul@gmail.com" required className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-secondary)'}}>Password</label>
            <input type="password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Min 8 characters" required minLength={8} className="input-field" />
          </div>

          {error && (
            <div className="p-3 rounded-xl border text-sm" style={{background:'rgba(239,68,68,0.08)',borderColor:'rgba(239,68,68,0.25)',color:'#f87171'}}>{error}</div>
          )}

          <button type="submit" disabled={loading||locked} className="btn-primary w-full py-3 mt-1">
            {loading ? <span className="flex items-center justify-center gap-2"><span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Loading...</span>
              : locked ? `🔒 Locked`
              : type==='sign-in' ? 'Sign In →' : 'Create Account →'}
          </button>
        </form>

        <p className="text-sm text-center" style={{color:'var(--text-secondary)'}}>
          {type==='sign-in' ? "Don't have an account? " : 'Already have an account? '}
          <Link href={type==='sign-in'?'/sign-up':'/sign-in'} className="font-semibold" style={{color:'var(--accent)'}}>
            {type==='sign-in'?'Sign up':'Sign in'}
          </Link>
        </p>
      </div>

      {/* Right — Visual */}
      <div className="auth-visual-side">
        {/* Animated background */}
        <div className="absolute inset-0" style={{background:'radial-gradient(circle at 30% 40%, rgba(99,102,241,0.15) 0%, transparent 50%), radial-gradient(circle at 70% 70%, rgba(139,92,246,0.1) 0%, transparent 50%)'}} />
        {/* Floating cards */}
        <div className="relative z-10 flex flex-col items-center gap-6 p-8 max-w-sm">
          <div className="size-16 rounded-2xl flex items-center justify-center text-3xl shadow-2xl" style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)',boxShadow:'0 20px 60px rgba(99,102,241,0.4)'}}>✨</div>
          <div className="text-center">
            <h2 className="text-2xl font-black text-white mb-2">AI-Powered Finance Tracking</h2>
            <p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>Upload your bank statement and get instant AI analysis of your spending patterns</p>
          </div>
          <div className="flex flex-col gap-3 w-full">
            {[
              {icon:'📊',text:'Auto-categorize 200+ transaction types'},
              {icon:'🤖',text:'Gemini AI financial advisor'},
              {icon:'📈',text:'Interactive charts & insights'},
              {icon:'🔒',text:'Secure — files processed locally'},
            ].map(f=>(
              <div key={f.text} className="flex items-center gap-3 p-3 rounded-xl" style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)'}}>
                <span>{f.icon}</span><span className="text-sm" style={{color:'var(--text-secondary)'}}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
