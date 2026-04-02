'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { logoutAccount } from '@/lib/actions/user.actions'
import { deleteAllTransactions } from '@/lib/actions/transaction.actions'

const CURRENCIES = [
  {code:'INR',symbol:'₹',name:'Indian Rupee',flag:'🇮🇳'},
  {code:'USD',symbol:'$',name:'US Dollar',flag:'🇺🇸'},
  {code:'EUR',symbol:'€',name:'Euro',flag:'🇪🇺'},
  {code:'GBP',symbol:'£',name:'British Pound',flag:'🇬🇧'},
  {code:'AED',symbol:'د.إ',name:'UAE Dirham',flag:'🇦🇪'},
  {code:'SGD',symbol:'S$',name:'Singapore Dollar',flag:'🇸🇬'},
  {code:'JPY',symbol:'¥',name:'Japanese Yen',flag:'🇯🇵'},
]

export default function SettingsClient({ user, txnCount }: { user: any; txnCount: number }) {
  const router = useRouter()
  const [currency, setCurrency] = useState('INR')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [sessionMins, setSessionMins] = useState(30)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    localStorage.setItem('fintracker-currency', currency)
    localStorage.setItem('fintracker-session-mins', sessionMins.toString())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleDeleteAll = async () => {
    setDeleting(true)
    await fetch('/api/transactions/delete', { method: 'POST' })
    setDeleted(true)
    setConfirmDelete(false)
    setDeleting(false)
    setTimeout(() => router.push('/dashboard'), 1500)
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-black text-white">Settings</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="p-5 rounded-2xl flex flex-col gap-4" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        <h3 className="font-bold text-white flex items-center gap-2">👤 Profile</h3>
        <div className="flex items-center gap-4">
          <div className="size-14 rounded-2xl flex items-center justify-center text-2xl font-black text-white"
            style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>
            {user?.firstName?.[0]?.toUpperCase()||'U'}
          </div>
          <div>
            <p className="text-lg font-bold text-white">{user?.firstName} {user?.lastName}</p>
            <p className="text-sm" style={{color:'var(--text-secondary)'}}>{user?.email}</p>
            <p className="text-xs mt-1" style={{color:'var(--text-muted)'}}>{txnCount} transactions loaded</p>
          </div>
        </div>
      </div>

      {/* Currency */}
      <div className="p-5 rounded-2xl flex flex-col gap-4" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        <h3 className="font-bold text-white flex items-center gap-2">💱 Display Currency</h3>
        <p className="text-xs" style={{color:'var(--text-secondary)'}}>All amounts will be displayed in this currency (live conversion from INR)</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CURRENCIES.map(c=>(
            <button key={c.code} onClick={()=>setCurrency(c.code)}
              className={`flex items-center gap-2 p-3 rounded-xl text-left transition-all ${currency===c.code?'scale-[1.02]':''}`}
              style={{background:currency===c.code?'rgba(99,102,241,0.15)':'var(--bg-secondary)',border:`1px solid ${currency===c.code?'var(--accent)':'var(--border)'}`}}>
              <span className="text-xl">{c.flag}</span>
              <div><p className="text-sm font-bold text-white">{c.code}</p>
              <p className="text-xs" style={{color:'var(--text-muted)'}}>{c.symbol}</p></div>
              {currency===c.code && <span className="ml-auto text-indigo-400 text-sm">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Session Timeout */}
      <div className="p-5 rounded-2xl flex flex-col gap-4" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        <h3 className="font-bold text-white flex items-center gap-2">⏱️ Session Timeout</h3>
        <p className="text-xs" style={{color:'var(--text-secondary)'}}>Auto-logout after this many minutes of inactivity</p>
        <div className="flex items-center gap-4">
          <input type="range" min={5} max={60} step={5} value={sessionMins} onChange={e=>setSessionMins(Number(e.target.value))}
            className="flex-1 accent-indigo-500" />
          <span className="text-lg font-black text-white w-16 text-right">{sessionMins} min</span>
        </div>
        <div className="flex gap-2">
          {[15,30,45,60].map(m=>(
            <button key={m} onClick={()=>setSessionMins(m)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${sessionMins===m?'text-white':'text-gray-400 hover:text-white'}`}
              style={{background:sessionMins===m?'var(--accent)':'var(--bg-secondary)',border:'1px solid var(--border)'}}>
              {m}m
            </button>
          ))}
        </div>
      </div>

      {/* Security Info */}
      <div className="p-5 rounded-2xl flex flex-col gap-3" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        <h3 className="font-bold text-white flex items-center gap-2">🔒 Security</h3>
        {[
          {icon:'✅',text:'HttpOnly secure session cookies'},
          {icon:'✅',text:'Auto-logout on inactivity'},
          {icon:'✅',text:'5-attempt rate limiting on login'},
          {icon:'✅',text:'Files parsed locally — never uploaded'},
          {icon:'✅',text:'All data encrypted at rest via Appwrite'},
        ].map(s=>(
          <div key={s.text} className="flex items-center gap-2 text-sm" style={{color:'var(--text-secondary)'}}>
            <span>{s.icon}</span>{s.text}
          </div>
        ))}
      </div>

      {/* Save button */}
      <button onClick={handleSave} className="btn-primary py-3 flex items-center justify-center gap-2">
        {saved ? '✅ Saved!' : '💾 Save Preferences'}
      </button>

      {/* Danger zone */}
      <div className="p-5 rounded-2xl flex flex-col gap-4" style={{background:'rgba(239,68,68,0.05)',border:'1px solid rgba(239,68,68,0.2)'}}>
        <h3 className="font-bold text-red-400 flex items-center gap-2">⚠️ Danger Zone</h3>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-sm font-semibold text-white">Delete All Transactions</p>
            <p className="text-xs mt-0.5" style={{color:'var(--text-secondary)'}}>Permanently delete all {txnCount} transactions. Cannot be undone.</p>
          </div>
          <button onClick={()=>setConfirmDelete(true)} className="px-4 py-2 rounded-xl text-sm font-semibold text-red-400 transition-all hover:bg-red-500/20"
            style={{border:'1px solid rgba(239,68,68,0.4)'}}>
            Delete All Data
          </button>
        </div>
      </div>

      {/* Confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{background:'rgba(0,0,0,0.7)',backdropFilter:'blur(4px)'}}>
          <div className="w-full max-w-sm mx-4 p-6 rounded-2xl flex flex-col gap-4" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="text-lg font-bold text-white">Delete all data?</h3>
            <p className="text-sm" style={{color:'var(--text-secondary)'}}>This will permanently delete all {txnCount} transactions. This cannot be undone.</p>
            {deleted && <p className="text-sm text-green-400 font-semibold">✅ All data deleted. Redirecting...</p>}
            <div className="flex gap-3">
              <button onClick={()=>setConfirmDelete(false)} disabled={deleting||deleted} className="btn-ghost flex-1 py-3 disabled:opacity-40">Cancel</button>
              <button onClick={handleDeleteAll} disabled={deleting||deleted}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-40 flex items-center justify-center gap-2"
                style={{background:'rgba(239,68,68,0.8)',border:'1px solid rgba(239,68,68,0.5)'}}>
                {deleting?<><span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Deleting...</>:'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
