'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { CATEGORY_META } from '@/lib/parser'
import CountUp from 'react-countup'

export default function DashboardClient({ user, transactions, stats }: any) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const hasData = transactions.length > 0
  const recentTxns = transactions.slice(0, 6)
  const topCategories = Object.entries(stats.byCategory || {})
    .sort(([,a],[,b]) => (b as number) - (a as number)).slice(0, 5)
  const bankName = transactions[0]?.bankName || 'Your Bank'
  const accountNo = transactions[0]?.accountNumber
  const savingsRate = Math.max(0, stats.savingsRate || 0)

  if (!mounted) return null

  return (
    <div className="p-6 lg:p-8 flex flex-col gap-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-white">
            Good day, <span className="gradient-text">{user?.firstName}!</span>
          </h1>
          <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>
            {hasData
              ? `${bankName}${accountNo ? ` ****${accountNo.slice(-4)}` : ''} · ${transactions.length} transactions`
              : 'Upload a bank statement to get started'}
          </p>
        </div>
        {hasData && (
          <Link href="/upload" className="btn-ghost text-sm flex items-center gap-2">⬆ New Statement</Link>
        )}
      </div>

      {/* No data */}
      {!hasData && (
        <div className="gradient-border p-10 flex flex-col items-center gap-5 text-center">
          <div className="size-20 rounded-3xl flex items-center justify-center text-4xl float"
            style={{background:'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.2))'}}>📊</div>
          <div>
            <h2 className="text-xl font-bold text-white mb-2">No data yet</h2>
            <p className="text-sm max-w-xs" style={{color:'var(--text-secondary)'}}>
              Upload your bank statement PDF or CSV to see AI-powered insights
            </p>
          </div>
          <Link href="/upload" className="btn-primary flex items-center gap-2 px-6 py-3">
            ⬆ Upload Bank Statement
          </Link>
          <div className="flex flex-wrap justify-center gap-2">
            {['Canara Bank PDF','HDFC CSV','SBI CSV','ICICI CSV','Any Indian Bank'].map(b => (
              <span key={b} className="text-xs px-3 py-1 rounded-lg"
                style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-muted)'}}>
                {b}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      {hasData && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {label:'Total Income',val:stats.totalIncome,color:'#10b981',icon:'💰',sub:'Credits'},
              {label:'Total Spent',val:stats.totalSpent,color:'#ef4444',icon:'💸',sub:'Debits'},
              {label:'Net Savings',val:Math.abs(stats.totalIncome-stats.totalSpent),
               color:stats.totalIncome>=stats.totalSpent?'#6366f1':'#ef4444',icon:stats.totalIncome>=stats.totalSpent?'✅':'⚠️',
               sub:stats.totalIncome>=stats.totalSpent?'Positive':'Overspent'},
              {label:'Savings Rate',val:savingsRate,color:savingsRate>=20?'#10b981':'#f59e0b',
               icon:'📈',sub:savingsRate>=20?'On track':'Below 20%',isPercent:true},
            ].map(s => (
              <div key={s.label} className="stat-card hover:border-indigo-500/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{color:'var(--text-muted)'}}>{s.label}</span>
                  <span className="text-xl">{s.icon}</span>
                </div>
                <div className="text-2xl font-black flex items-baseline gap-0.5" style={{color:s.color}}>
                  {!s.isPercent && <span className="text-base font-normal" style={{color:'var(--text-muted)'}}>₹</span>}
                  <CountUp end={s.val} decimals={s.isPercent?1:0} separator="," duration={1.2} />
                  {s.isPercent && <span className="text-base font-normal" style={{color:'var(--text-muted)'}}>%</span>}
                </div>
                <p className="text-xs mt-1" style={{color:'var(--text-secondary)'}}>{s.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Categories */}
            <div className="stat-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white">Top Spending</h3>
                <Link href="/analytics" className="text-xs" style={{color:'var(--accent)'}}>Analytics →</Link>
              </div>
              {topCategories.length === 0 ? (
                <p className="text-sm text-center py-4" style={{color:'var(--text-muted)'}}>No spending data</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {topCategories.map(([cat, amount]) => {
                    const pct = stats.totalSpent > 0 ? Math.round((amount as number)/stats.totalSpent*100) : 0
                    const meta = CATEGORY_META[cat]||CATEGORY_META['Other']
                    return (
                      <div key={cat}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-white flex items-center gap-1.5">
                            {meta.icon} {cat}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                              style={{background:meta.bg,color:meta.color}}>{pct}%</span>
                            <span className="text-sm font-bold text-white">
                              ₹{(amount as number).toLocaleString('en-IN',{maximumFractionDigits:0})}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 rounded-full" style={{background:'var(--border)'}}>
                          <div className="h-1.5 rounded-full transition-all duration-700"
                            style={{width:`${pct}%`,background:meta.color}} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="lg:col-span-2 stat-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white">Recent Transactions</h3>
                <Link href="/transactions" className="text-xs" style={{color:'var(--accent)'}}>View all →</Link>
              </div>
              <div className="flex flex-col gap-2">
                {recentTxns.map((txn: any) => {
                  const meta = CATEGORY_META[txn.category]||CATEGORY_META['Other']
                  const isDebit = txn.amount < 0
                  return (
                    <div key={txn.id} className="flex items-center gap-3 p-3 rounded-xl transition-all hover:scale-[1.005]"
                      style={{background:'var(--bg-secondary)',border:'1px solid var(--border)'}}>
                      <div className="size-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                        style={{background:meta.bg}}>{meta.icon}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{txn.name}</p>
                        <p className="text-xs" style={{color:'var(--text-muted)'}}>
                          {new Date(txn.date).toLocaleDateString('en-IN',{day:'numeric',month:'short'})} · {txn.paymentChannel}
                        </p>
                      </div>
                      <span className={`text-sm font-bold shrink-0 ${isDebit?'text-red-400':'text-green-400'}`}>
                        {isDebit?'-':'+'  }₹{Math.abs(txn.amount).toLocaleString('en-IN',{maximumFractionDigits:0})}
                      </span>
                    </div>
                  )
                })}
                {recentTxns.length === 0 && (
                  <p className="text-sm text-center py-6" style={{color:'var(--text-muted)'}}>No transactions yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {href:'/upload',icon:'⬆',label:'New Statement',sub:'Upload PDF/CSV'},
              {href:'/analytics',icon:'◈',label:'Analytics',sub:'Charts & trends'},
              {href:'/budget',icon:'◎',label:'Budget Plan',sub:'Set limits'},
              {href:'/ai-advisor',icon:'✦',label:'Ask Finn AI',sub:'Get advice'},
            ].map(a => (
              <Link key={a.href} href={a.href}
                className="stat-card flex items-center gap-3 hover:border-indigo-500/30 group cursor-pointer">
                <div className="size-10 rounded-xl flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform"
                  style={{background:'rgba(99,102,241,0.12)'}}>{a.icon}</div>
                <div className="hidden sm:block min-w-0">
                  <p className="text-sm font-semibold text-white">{a.label}</p>
                  <p className="text-xs truncate" style={{color:'var(--text-muted)'}}>{a.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
