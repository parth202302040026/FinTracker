'use client'
import { useState } from 'react'
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { CATEGORY_META } from '@/lib/parser'
import Link from 'next/link'

const COLORS = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ec4899','#ef4444','#f97316','#3b82f6','#a78bfa']

export default function AnalyticsClient({ transactions, stats }: { transactions: any[]; stats: any }) {
  const [activeTab, setActiveTab] = useState<'overview'|'monthly'|'categories'|'patterns'>('overview')

  const monthlyData = Object.entries(stats.byMonth||{}).reverse().map(([month,data]:any)=>({
    month, income: Math.round(data.income), spent: Math.round(data.spent), savings: Math.round(data.income-data.spent)
  })).slice(0,6)

  const categoryData = Object.entries(stats.byCategory||{}).sort(([,a],[,b])=>(b as number)-(a as number)).slice(0,8).map(([name,value])=>{
    const meta = CATEGORY_META[name]||CATEGORY_META['Other']
    return { name, value: Math.round(value as number), fill: meta.color, icon: meta.icon }
  })

  const weeklyData = Object.entries(stats.byWeek||{}).reverse().slice(0,8).map(([week,amount])=>({week, amount: Math.round(amount as number)}))

  const CustomTooltip = ({active,payload,label}:any) => {
    if(!active||!payload?.length) return null
    return (
      <div className="p-3 rounded-xl text-sm" style={{background:'#1a1f32',border:'1px solid #2a3060'}}>
        <p className="font-semibold text-white mb-2">{label}</p>
        {payload.map((p:any)=>(
          <p key={p.name} style={{color:p.color}}>
            {p.name}: ₹{p.value?.toLocaleString('en-IN',{maximumFractionDigits:0})}
          </p>
        ))}
      </div>
    )
  }

  const hasData = transactions.length > 0

  if (!hasData) return (
    <div className="p-8 flex flex-col items-center justify-center gap-4 text-center" style={{minHeight:'60vh'}}>
      <span className="text-5xl">📊</span>
      <h2 className="text-xl font-bold text-white">No data to analyze</h2>
      <p className="text-sm" style={{color:'var(--text-secondary)'}}>Upload a bank statement first</p>
      <Link href="/upload" className="btn-primary">⬆ Upload Statement</Link>
    </div>
  )

  const tabs = [
    {id:'overview',label:'Overview'},
    {id:'monthly',label:'Monthly Trends'},
    {id:'categories',label:'Categories'},
    {id:'patterns',label:'Patterns'},
  ] as const

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-black text-white">Analytics</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Visual breakdown of your financial data</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1.5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
        {tabs.map(tab=>(
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${activeTab===tab.id?'text-white':'text-gray-400 hover:text-white'}`}
            style={activeTab===tab.id?{background:'linear-gradient(135deg,#6366f1,#8b5cf6)',boxShadow:'0 4px 15px rgba(99,102,241,0.3)'}:{}}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab==='overview' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Income vs Spending */}
            <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <h3 className="font-bold text-white mb-4">Income vs Spending</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2440" />
                  <XAxis dataKey="month" tick={{fill:'#64748b',fontSize:11}} />
                  <YAxis tick={{fill:'#64748b',fontSize:11}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4,4,0,0]} />
                  <Bar dataKey="spent" name="Spent" fill="#6366f1" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Donut chart */}
            <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <h3 className="font-bold text-white mb-4">Spending Distribution</h3>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                      {categoryData.map((entry,i)=><Cell key={i} fill={entry.fill} />)}
                    </Pie>
                    <Tooltip formatter={(v:any)=>`₹${v.toLocaleString('en-IN',{maximumFractionDigits:0})}`} contentStyle={{background:'#1a1f32',border:'1px solid #2a3060',borderRadius:'12px'}} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {categoryData.slice(0,5).map(c=>(
                  <span key={c.name} className="text-xs flex items-center gap-1 px-2 py-1 rounded-lg" style={{background:`${c.fill}15`,color:c.fill,border:`1px solid ${c.fill}30`}}>
                    {c.icon} {c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Savings trend */}
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-4">Savings Trend</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2440" />
                <XAxis dataKey="month" tick={{fill:'#64748b',fontSize:11}} />
                <YAxis tick={{fill:'#64748b',fontSize:11}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="savings" name="Savings" stroke="#6366f1" fill="url(#savingsGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Monthly */}
      {activeTab==='monthly' && (
        <div className="flex flex-col gap-5">
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-4">Monthly Cash Flow</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2440" />
                <XAxis dataKey="month" tick={{fill:'#64748b',fontSize:12}} />
                <YAxis tick={{fill:'#64748b',fontSize:12}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{color:'#94a3b8',fontSize:'12px'}} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[6,6,0,0]} />
                <Bar dataKey="spent" name="Spent" fill="#ef4444" radius={[6,6,0,0]} />
                <Bar dataKey="savings" name="Savings" fill="#6366f1" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {monthlyData.map(m=>(
              <div key={m.month} className="p-4 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
                <p className="text-sm font-bold text-white mb-3">{m.month}</p>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between"><span className="text-xs text-green-400">Income</span><span className="text-xs font-bold text-green-400">₹{m.income.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span className="text-xs text-red-400">Spent</span><span className="text-xs font-bold text-red-400">₹{m.spent.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between pt-1" style={{borderTop:'1px solid var(--border)'}}>
                    <span className="text-xs" style={{color:'var(--text-muted)'}}>Savings</span>
                    <span className={`text-xs font-bold ${m.savings>=0?'text-indigo-400':'text-red-400'}`}>₹{m.savings.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      {activeTab==='categories' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <h3 className="font-bold text-white mb-4">Category Breakdown</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categoryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2440" horizontal={false} />
                  <XAxis type="number" tick={{fill:'#64748b',fontSize:11}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} width={100} />
                  <Tooltip formatter={(v:any)=>`₹${v.toLocaleString('en-IN',{maximumFractionDigits:0})}`} contentStyle={{background:'#1a1f32',border:'1px solid #2a3060',borderRadius:'12px'}} />
                  <Bar dataKey="value" radius={[0,6,6,0]}>
                    {categoryData.map((entry,i)=><Cell key={i} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="p-5 rounded-2xl flex flex-col gap-3" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <h3 className="font-bold text-white">Category Details</h3>
              {categoryData.map(c=>{
                const pct = stats.totalSpent>0?Math.round(c.value/stats.totalSpent*100):0
                return (
                  <div key={c.name}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-white flex items-center gap-2">{c.icon} {c.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{background:`${c.fill}20`,color:c.fill}}>{pct}%</span>
                        <span className="text-sm font-bold text-white">₹{c.value.toLocaleString('en-IN',{maximumFractionDigits:0})}</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full" style={{background:'var(--border)'}}>
                      <div className="h-1.5 rounded-full transition-all duration-700" style={{width:`${pct}%`,background:c.fill}} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Patterns */}
      {activeTab==='patterns' && (
        <div className="flex flex-col gap-5">
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-4">Weekly Spending</h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="wkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2440" />
                <XAxis dataKey="week" tick={{fill:'#64748b',fontSize:11}} />
                <YAxis tick={{fill:'#64748b',fontSize:11}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="amount" name="Spending" stroke="#06b6d4" fill="url(#wkGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {/* Stats cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <p className="text-xs uppercase tracking-wider mb-2" style={{color:'var(--text-muted)'}}>Largest Transaction</p>
              {(()=>{
                const biggest = transactions.filter(t=>t.amount<0).sort((a,b)=>a.amount-b.amount)[0]
                if(!biggest) return <p className="text-sm text-gray-500">No data</p>
                return (<>
                  <p className="text-lg font-black text-red-400">₹{Math.abs(biggest.amount).toLocaleString('en-IN',{maximumFractionDigits:0})}</p>
                  <p className="text-xs mt-1 text-white truncate">{biggest.name}</p>
                  <p className="text-xs" style={{color:'var(--text-muted)'}}>{biggest.category}</p>
                </>)
              })()}
            </div>
            <div className="p-4 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <p className="text-xs uppercase tracking-wider mb-2" style={{color:'var(--text-muted)'}}>Avg Daily Spend</p>
              {(()=>{
                const debits = transactions.filter(t=>t.amount<0)
                const days = debits.length>0?Math.max(1,Math.ceil((new Date(debits[0].date).getTime()-new Date(debits[debits.length-1].date).getTime())/(86400000))):1
                const avg = stats.totalSpent/days
                return (<>
                  <p className="text-lg font-black text-indigo-400">₹{avg.toLocaleString('en-IN',{maximumFractionDigits:0})}</p>
                  <p className="text-xs mt-1" style={{color:'var(--text-muted)'}}>Per day average</p>
                </>)
              })()}
            </div>
            <div className="p-4 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
              <p className="text-xs uppercase tracking-wider mb-2" style={{color:'var(--text-muted)'}}>Top Channel</p>
              {(()=>{
                const channels: Record<string,number>= {}
                transactions.forEach(t=>{channels[t.paymentChannel]=(channels[t.paymentChannel]||0)+1})
                const top = Object.entries(channels).sort(([,a],[,b])=>b-a)[0]
                if(!top) return <p className="text-sm text-gray-500">No data</p>
                return (<>
                  <p className="text-lg font-black text-cyan-400">{top[0]}</p>
                  <p className="text-xs mt-1" style={{color:'var(--text-muted)'}}>{top[1]} transactions</p>
                </>)
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
