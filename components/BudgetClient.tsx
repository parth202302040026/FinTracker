'use client'
import { useState, useEffect } from 'react'
import { CATEGORY_META } from '@/lib/parser'
import Link from 'next/link'

const SPEND_CATS = ['Food & Dining','Travel','Shopping','Entertainment','Bills & Utilities','Healthcare','Education','Rent & Housing','Investment','Other']

export default function BudgetClient({ stats, transactions }: { stats: any; transactions: any[] }) {
  const [limits, setLimits] = useState<Record<string,number>>({})
  const [editing, setEditing] = useState<string|null>(null)
  const [editVal, setEditVal] = useState('')
  const [aiAdvice, setAiAdvice] = useState('')
  const [loadingAI, setLoadingAI] = useState(false)
  const [tab, setTab] = useState<'overview'|'categories'|'advisor'>('overview')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newCat, setNewCat] = useState({ name:'', limit:'', emoji:'📦' })
  const [customCats, setCustomCats] = useState<{name:string;limit:number;emoji:string}[]>([])

  const income = stats.totalIncome || 0
  const spent = stats.totalSpent || 0
  const hasData = transactions.length > 0

  useEffect(() => {
    if (income > 0) {
      setLimits({
        'Food & Dining': Math.round(income*0.10/100)*100,
        'Travel': Math.round(income*0.08/100)*100,
        'Shopping': Math.round(income*0.10/100)*100,
        'Entertainment': Math.round(income*0.05/100)*100,
        'Bills & Utilities': Math.round(income*0.10/100)*100,
        'Healthcare': Math.round(income*0.05/100)*100,
        'Education': Math.round(income*0.04/100)*100,
        'Rent & Housing': Math.round(income*0.30/100)*100,
        'Investment': Math.round(income*0.20/100)*100,
        'Other': Math.round(income*0.03/100)*100,
      })
    } else {
      setLimits({ 'Food & Dining':5000,'Travel':4000,'Shopping':6000,'Entertainment':2000,'Bills & Utilities':3000,'Healthcare':2000,'Education':2000,'Rent & Housing':15000,'Investment':5000,'Other':2000 })
    }
  }, [income])

  const allCats = [
    ...SPEND_CATS.map(name => {
      const meta = CATEGORY_META[name]||CATEGORY_META['Other']
      const actualSpent = stats.byCategory?.[name] || 0
      const limit = limits[name] || 0
      const pct = limit > 0 ? Math.round((actualSpent/limit)*100) : 0
      const isOver = actualSpent > limit && limit > 0
      return { name, icon: meta.icon, color: meta.color, bg: meta.bg, actualSpent, limit, pct, isOver }
    }),
    ...customCats.map(c => {
      const actualSpent = stats.byCategory?.[c.name] || 0
      const pct = c.limit > 0 ? Math.round((actualSpent/c.limit)*100) : 0
      return { name: c.name, icon: c.emoji, color: '#6366f1', bg: 'rgba(99,102,241,0.12)', actualSpent, limit: c.limit, pct, isOver: actualSpent > c.limit && c.limit > 0 }
    })
  ]

  const totalBudgeted = allCats.reduce((s,c)=>s+c.limit,0)
  const totalUsed = allCats.reduce((s,c)=>s+c.actualSpent,0)
  const healthPct = totalBudgeted > 0 ? Math.round((totalUsed/totalBudgeted)*100) : 0
  const overCount = allCats.filter(c=>c.isOver).length
  const savingsRate = income > 0 ? ((income-spent)/income*100) : 0

  const getAI = async () => {
    setLoadingAI(true)
    try {
      const res = await fetch('/api/ai', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          messages:[{role:'user',content:`Analyze my budget: income ₹${income.toFixed(0)}, spent ₹${spent.toFixed(0)}, savings rate ${savingsRate.toFixed(1)}%. Budget limits: ${allCats.map(c=>`${c.name}: ₹${c.limit} (spent ₹${c.actualSpent.toFixed(0)})`).join(', ')}. Give specific actionable advice with ₹ amounts.`}],
          financialData:{ transactions, totalBalance: income-spent, userName:'User', totalIncome: income, totalSpent: spent }
        })
      })
      const d = await res.json()
      setAiAdvice(d.reply)
    } catch { setAiAdvice('Unable to generate advice. Please try again.') }
    finally { setLoadingAI(false) }
  }

  const saveEdit = (name: string) => {
    const val = parseFloat(editVal)
    if (!isNaN(val) && val >= 0) {
      setLimits(prev => ({...prev, [name]: val}))
      if (customCats.find(c=>c.name===name)) {
        setCustomCats(prev => prev.map(c => c.name===name ? {...c, limit:val} : c))
      }
    }
    setEditing(null)
  }

  const addCustomCategory = () => {
    if (!newCat.name.trim() || !newCat.limit) return
    setCustomCats(prev => [...prev, { name: newCat.name.trim(), limit: Number(newCat.limit), emoji: newCat.emoji }])
    setNewCat({ name:'', limit:'', emoji:'📦' })
    setShowAddModal(false)
  }

  const removeCat = (name: string) => {
    setCustomCats(prev => prev.filter(c=>c.name!==name))
  }

  const renderMarkdown = (text: string) => {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g)
      return (
        <p key={i} className={`text-sm leading-relaxed ${!line.trim() ? 'h-2' : ''}`} style={{color:'var(--text-secondary)'}}>
          {parts.map((p,j) => p.startsWith('**') && p.endsWith('**')
            ? <strong key={j} className="text-white font-semibold">{p.slice(2,-2)}</strong>
            : p
          )}
        </p>
      )
    })
  }

  if (!hasData) return (
    <div className="p-8 flex flex-col items-center gap-4 text-center" style={{minHeight:'60vh',justifyContent:'center'}}>
      <span className="text-5xl">◎</span>
      <h2 className="text-xl font-bold text-white">No data yet</h2>
      <p className="text-sm" style={{color:'var(--text-secondary)'}}>Upload a bank statement to use Budget Planner</p>
      <Link href="/upload" className="btn-primary">⬆ Upload Statement</Link>
    </div>
  )

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-white">Budget Planner</h1>
          <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Set limits · Track spending · AI-powered advice</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{label:`Income ₹${income.toLocaleString('en-IN',{maximumFractionDigits:0})}`,color:'rgba(16,185,129,0.1)',text:'#34d399',border:'rgba(16,185,129,0.2)'},
            {label:`Spent ₹${spent.toLocaleString('en-IN',{maximumFractionDigits:0})}`,color:'rgba(239,68,68,0.1)',text:'#f87171',border:'rgba(239,68,68,0.2)'},
            {label:`Savings ${savingsRate.toFixed(1)}%`,color:'rgba(99,102,241,0.1)',text:'#818cf8',border:'rgba(99,102,241,0.2)'},
          ].map(s=>(
            <span key={s.label} className="text-xs font-semibold px-3 py-2 rounded-xl" style={{background:s.color,color:s.text,border:`1px solid ${s.border}`}}>{s.label}</span>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1.5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        {[{id:'overview',label:'Overview'},{id:'categories',label:'Categories'},{id:'advisor',label:'AI Advisor'}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id as any)}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${tab===t.id?'text-white':'text-gray-400 hover:text-white'}`}
            style={tab===t.id?{background:'linear-gradient(135deg,#6366f1,#8b5cf6)',boxShadow:'0 4px 15px rgba(99,102,241,0.3)'}:{}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab==='overview' && (
        <div className="flex flex-col gap-5">
          {/* Health ring */}
          <div className="p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-6" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <div className="relative size-32 shrink-0">
              <svg className="size-32 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#1e2440" strokeWidth="10" />
                <circle cx="50" cy="50" r="42" fill="none"
                  stroke={healthPct>90?'#ef4444':healthPct>70?'#f59e0b':'#6366f1'}
                  strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${Math.min(healthPct,100)*2.64} 264`}
                  className="transition-all duration-1000" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-white">{Math.min(healthPct,100)}%</span>
                <span className="text-xs" style={{color:'var(--text-muted)'}}>used</span>
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-3">
              <h3 className="text-lg font-bold text-white">Budget Health</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {label:'Total Budgeted',val:`₹${totalBudgeted.toLocaleString('en-IN',{maximumFractionDigits:0})}`},
                  {label:'Total Spent',val:`₹${totalUsed.toLocaleString('en-IN',{maximumFractionDigits:0})}`,red:totalUsed>totalBudgeted},
                  {label:'Remaining',val:`₹${Math.abs(totalBudgeted-totalUsed).toLocaleString('en-IN',{maximumFractionDigits:0})} ${totalBudgeted<totalUsed?'over':'left'}`,red:totalBudgeted<totalUsed},
                  {label:'Over Budget',val:`${overCount} categor${overCount!==1?'ies':'y'}`,red:overCount>0},
                ].map(s=>(
                  <div key={s.label} className="p-3 rounded-xl" style={{background:'var(--bg-secondary)',border:'1px solid var(--border)'}}>
                    <p className="text-xs mb-1" style={{color:'var(--text-muted)'}}>{s.label}</p>
                    <p className={`text-sm font-bold ${s.red?'text-red-400':'text-white'}`}>{s.val}</p>
                  </div>
                ))}
              </div>
              {overCount > 0 && (
                <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)',color:'#f87171'}}>
                  ⚠️ {overCount} categor{overCount!==1?'ies are':'y is'} over budget — review your spending
                </div>
              )}
            </div>
          </div>

          {/* 50/30/20 Rule */}
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-1">50/30/20 Rule</h3>
            <p className="text-xs mb-4" style={{color:'var(--text-muted)'}}>Recommended budget split based on your income of ₹{income.toLocaleString('en-IN',{maximumFractionDigits:0})}</p>
            <div className="flex flex-col gap-4">
              {[
                {label:'Needs',pct:50,desc:'Rent, utilities, groceries, transport',color:'#6366f1',actual:spent*0.6},
                {label:'Wants',pct:30,desc:'Shopping, dining, entertainment',color:'#06b6d4',actual:spent*0.3},
                {label:'Savings',pct:20,desc:'Investments, emergency fund, goals',color:'#10b981',actual:Math.max(0,income-spent)},
              ].map(r=>{
                const recommended = income*(r.pct/100)
                const actualPct = income>0?Math.round((r.actual/income)*100):0
                return (
                  <div key={r.label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="size-2.5 rounded-full" style={{background:r.color}} />
                        <span className="text-sm font-semibold text-white">{r.label}</span>
                        <span className="text-xs hidden sm:inline" style={{color:'var(--text-muted)'}}>{r.desc}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs" style={{color:'var(--text-muted)'}}>Target ₹{recommended.toLocaleString('en-IN',{maximumFractionDigits:0})}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${actualPct<=r.pct?'text-green-400':'text-red-400'}`}
                          style={{background:actualPct<=r.pct?'rgba(16,185,129,0.1)':'rgba(239,68,68,0.1)'}}>{actualPct}%</span>
                      </div>
                    </div>
                    <div className="relative h-2 rounded-full" style={{background:'var(--border)'}}>
                      <div className="absolute top-0 bottom-0 w-px" style={{left:`${r.pct}%`,background:'rgba(255,255,255,0.2)',zIndex:10}} />
                      <div className="h-2 rounded-full transition-all duration-700" style={{width:`${Math.min(actualPct,100)}%`,background:r.color}} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Category snapshot grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {allCats.slice(0,10).map(c=>(
              <div key={c.name} className="p-3 rounded-2xl flex flex-col gap-2 transition-all hover:scale-[1.02]"
                style={{background:c.isOver?'rgba(239,68,68,0.06)':'var(--bg-card)',border:`1px solid ${c.isOver?'rgba(239,68,68,0.3)':'var(--border)'}`}}>
                <div className="flex items-center justify-between">
                  <span className="text-xl">{c.icon}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${c.isOver?'text-red-400':c.pct>70?'text-yellow-400':'text-green-400'}`}
                    style={{background:c.isOver?'rgba(239,68,68,0.15)':c.pct>70?'rgba(245,158,11,0.15)':'rgba(16,185,129,0.15)'}}>
                    {c.pct}%
                  </span>
                </div>
                <p className="text-xs text-white font-semibold leading-tight">{c.name}</p>
                <p className="text-sm font-black" style={{color:c.color}}>₹{c.actualSpent.toLocaleString('en-IN',{maximumFractionDigits:0})}</p>
                <div className="h-1 rounded-full" style={{background:'var(--border)'}}>
                  <div className="h-1 rounded-full transition-all duration-700" style={{width:`${Math.min(c.pct,100)}%`,background:c.isOver?'#ef4444':c.color}} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB — Manual editing */}
      {tab==='categories' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm" style={{color:'var(--text-secondary)'}}>{allCats.length} categories · Click limit to edit · Drag to reorder</p>
            <button onClick={()=>setShowAddModal(true)} className="btn-primary text-sm py-2 px-4">+ Add Category</button>
          </div>

          <div className="flex flex-col gap-3">
            {allCats.map(c => (
              <div key={c.name} className="p-4 rounded-2xl transition-all"
                style={{background:'var(--bg-card)',border:`1px solid ${c.isOver?'rgba(239,68,68,0.4)':'var(--border)'}`,boxShadow:c.isOver?'0 0 20px rgba(239,68,68,0.05)':'none'}}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{background:c.bg}}>{c.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white">{c.name}</h4>
                      <div className="flex items-center gap-2">
                        {c.isOver && <span className="text-xs font-bold px-2 py-0.5 rounded-full text-red-400" style={{background:'rgba(239,68,68,0.12)'}}>₹{(c.actualSpent-c.limit).toFixed(0)} over</span>}
                        {customCats.find(cc=>cc.name===c.name) && (
                          <button onClick={()=>removeCat(c.name)} className="text-xs text-gray-600 hover:text-red-400 transition-colors">✕</button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs mt-0.5" style={{color:c.isOver?'#f87171':'var(--text-muted)'}}>
                      ₹{c.actualSpent.toLocaleString('en-IN',{maximumFractionDigits:0})} spent
                      {c.limit > 0 && <span> · {c.isOver ? <span className="text-red-400">₹{(c.actualSpent-c.limit).toFixed(0)} over limit</span> : <span className="text-green-400">₹{(c.limit-c.actualSpent).toFixed(0)} remaining</span>}</span>}
                    </p>
                  </div>
                </div>

                {/* Progress */}
                <div className="relative h-2 rounded-full mb-3" style={{background:'var(--border)'}}>
                  <div className="h-2 rounded-full transition-all duration-700" style={{width:`${Math.min(c.pct,100)}%`,
                    background:c.isOver?'linear-gradient(90deg,#ef4444,#f87171)':c.pct>70?'linear-gradient(90deg,#f59e0b,#fbbf24)':`linear-gradient(90deg,${c.color},${c.color}cc)`}} />
                  {c.pct>100 && <div className="absolute inset-y-0 right-0 w-8 rounded-r-full animate-pulse" style={{background:'rgba(239,68,68,0.3)'}} />}
                </div>

                {/* Limit editor */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs" style={{color:'var(--text-muted)'}}>Monthly Limit:</span>
                    {editing===c.name ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs" style={{color:'var(--text-muted)'}}>₹</span>
                        <input type="number" value={editVal} autoFocus
                          onChange={e=>setEditVal(e.target.value)}
                          onBlur={()=>saveEdit(c.name)}
                          onKeyDown={e=>{if(e.key==='Enter')saveEdit(c.name);if(e.key==='Escape')setEditing(null)}}
                          className="w-24 text-sm font-bold outline-none rounded-lg px-2 py-1"
                          style={{background:'var(--bg-secondary)',border:'1px solid var(--accent)',color:'white'}} />
                        <button onClick={()=>saveEdit(c.name)} className="text-xs font-bold" style={{color:'var(--accent)'}}>✓ Save</button>
                      </div>
                    ) : (
                      <button onClick={()=>{setEditing(c.name);setEditVal(c.limit.toString())}}
                        className="flex items-center gap-1.5 text-sm font-bold text-white hover:text-indigo-400 transition-colors group">
                        ₹{c.limit.toLocaleString('en-IN',{maximumFractionDigits:0})}
                        <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity" style={{color:'var(--text-muted)'}}>✏️ edit</span>
                      </button>
                    )}
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.isOver?'text-red-400':c.pct>70?'text-yellow-400':'text-green-400'}`}
                    style={{background:c.isOver?'rgba(239,68,68,0.12)':c.pct>70?'rgba(245,158,11,0.12)':'rgba(16,185,129,0.12)'}}>
                    {c.pct}% used
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Add modal */}
          {showAddModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center" style={{background:'rgba(0,0,0,0.7)',backdropFilter:'blur(4px)'}}>
              <div className="w-full max-w-sm mx-4 p-6 rounded-2xl flex flex-col gap-4" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
                <h3 className="text-lg font-bold text-white">Add Budget Category</h3>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{color:'var(--text-secondary)'}}>Category Name</label>
                  <input value={newCat.name} onChange={e=>setNewCat(p=>({...p,name:e.target.value}))} placeholder="e.g. Gym & Fitness" className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{color:'var(--text-secondary)'}}>Pick Emoji</label>
                  <div className="flex flex-wrap gap-2">
                    {['🏋️','🎮','📚','✈️','🎵','🐾','🏠','💄','🍷','⚽','🎨','💻','🚴','🧘','🛒','🎁'].map(em=>(
                      <button key={em} onClick={()=>setNewCat(p=>({...p,emoji:em}))}
                        className={`size-9 flex items-center justify-center rounded-xl text-lg transition-all ${newCat.emoji===em?'scale-110':''}`}
                        style={{background:newCat.emoji===em?'rgba(99,102,241,0.2)':'var(--bg-secondary)',border:`1px solid ${newCat.emoji===em?'var(--accent)':'var(--border)'}`}}>
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{color:'var(--text-secondary)'}}>Monthly Limit (₹)</label>
                  <input type="number" value={newCat.limit} onChange={e=>setNewCat(p=>({...p,limit:e.target.value}))} placeholder="e.g. 3000" className="input-field" />
                </div>
                <div className="flex gap-3 mt-2">
                  <button onClick={()=>{setShowAddModal(false);setNewCat({name:'',limit:'',emoji:'📦'})}} className="btn-ghost flex-1 py-3">Cancel</button>
                  <button onClick={addCustomCategory} disabled={!newCat.name||!newCat.limit} className="btn-primary flex-1 py-3 disabled:opacity-40">Add Category</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI ADVISOR TAB */}
      {tab==='advisor' && (
        <div className="flex flex-col gap-5">
          <div className="p-6 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <div className="flex items-center gap-3 mb-5">
              <div className="size-12 rounded-2xl flex items-center justify-center text-2xl" style={{background:'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.2))'}}>✦</div>
              <div>
                <h3 className="text-lg font-bold text-white">Finn AI Budget Analysis</h3>
                <p className="text-sm" style={{color:'var(--text-secondary)'}}>Personalized advice based on your real spending data</p>
              </div>
            </div>

            {aiAdvice ? (
              <div className="p-4 rounded-xl mb-4 flex flex-col gap-2" style={{background:'var(--bg-secondary)',border:'1px solid var(--border)'}}>
                {renderMarkdown(aiAdvice)}
              </div>
            ) : (
              <div className="p-8 rounded-xl mb-4 flex flex-col items-center gap-2 text-center" style={{background:'var(--bg-secondary)',border:'1px dashed var(--border)'}}>
                <span className="text-4xl opacity-30">🤖</span>
                <p className="text-sm" style={{color:'var(--text-muted)'}}>Click below to get your personalized budget analysis</p>
              </div>
            )}

            <button onClick={getAI} disabled={loadingAI} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
              {loadingAI ? <><span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Analyzing your finances...</>
                : aiAdvice ? '🔄 Refresh Analysis' : '✦ Generate AI Budget Analysis'}
            </button>
          </div>

          {/* Smart tips */}
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-4">Smart Budget Tips</h3>
            <div className="flex flex-col gap-3">
              {[
                {icon:'💡',title:'Pay Yourself First',desc:`Auto-transfer ₹${Math.round(income*0.2/100)*100 || 5000} to savings on salary day before spending.`,color:'rgba(99,102,241,0.1)',border:'rgba(99,102,241,0.2)'},
                {icon:'📱',title:'Track Daily',desc:'Spending 60 seconds on your budget daily keeps you 3x more likely to hit your goals.',color:'rgba(6,182,212,0.1)',border:'rgba(6,182,212,0.2)'},
                {icon:'🎯',title:'Zero-Based Budget',desc:`Every rupee of ₹${income.toLocaleString('en-IN',{maximumFractionDigits:0})} income should be assigned — including savings.`,color:'rgba(245,158,11,0.1)',border:'rgba(245,158,11,0.2)'},
                {icon:'🔔',title:'80% Alert Rule',desc:'Mentally alert yourself at 80% of each limit — gives time to adjust before overspending.',color:'rgba(236,72,153,0.1)',border:'rgba(236,72,153,0.2)'},
              ].map(tip=>(
                <div key={tip.title} className="flex items-start gap-3 p-4 rounded-xl" style={{background:tip.color,border:`1px solid ${tip.border}`}}>
                  <span className="text-2xl shrink-0">{tip.icon}</span>
                  <div><p className="text-sm font-semibold text-white">{tip.title}</p>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{color:'var(--text-secondary)'}}>{tip.desc}</p></div>
                </div>
              ))}
            </div>
          </div>

          {/* Over budget alert */}
          {overCount > 0 && (
            <div className="p-5 rounded-2xl" style={{background:'rgba(239,68,68,0.05)',border:'1px solid rgba(239,68,68,0.25)'}}>
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">⚠️ Action Needed</h3>
              <div className="flex flex-col gap-2">
                {allCats.filter(c=>c.isOver).map(c=>(
                  <div key={c.name} className="flex items-center justify-between p-3 rounded-xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
                    <div className="flex items-center gap-2"><span>{c.icon}</span><span className="text-sm font-medium text-white">{c.name}</span></div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-400">₹{(c.actualSpent-c.limit).toFixed(0)} over</p>
                      <p className="text-xs" style={{color:'var(--text-muted)'}}>₹{c.actualSpent.toFixed(0)} / ₹{c.limit}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
