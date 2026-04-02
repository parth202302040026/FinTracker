'use client'
import { useState, useMemo, useEffect } from 'react'
import { CATEGORY_META } from '@/lib/parser'
import { saveRule } from '@/lib/category-memory'

const ALL_CATS = Object.keys(CATEGORY_META)

// Date range helpers
function getDateRange(filter: string): { from: Date | null; to: Date | null } {
  const now = new Date()
  const to = new Date(now)

  if (filter === 'this-week') {
    const from = new Date(now)
    from.setDate(now.getDate() - now.getDay())
    from.setHours(0,0,0,0)
    return { from, to }
  }
  if (filter === 'last-week') {
    const to = new Date(now)
    to.setDate(now.getDate() - now.getDay() - 1)
    to.setHours(23,59,59,999)
    const from = new Date(to)
    from.setDate(to.getDate() - 6)
    from.setHours(0,0,0,0)
    return { from, to }
  }
  if (filter === 'this-month') {
    const from = new Date(now.getFullYear(), now.getMonth(), 1)
    return { from, to }
  }
  if (filter === 'last-month') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)
    return { from, to }
  }
  if (filter === 'last-3-months') {
    const from = new Date(now)
    from.setMonth(from.getMonth() - 3)
    return { from, to }
  }
  if (filter === 'last-6-months') {
    const from = new Date(now)
    from.setMonth(from.getMonth() - 6)
    return { from, to }
  }
  return { from: null, to: null }
}

export default function TransactionsClient({ transactions: initialTxns }: { transactions: any[] }) {
  const [transactions, setTransactions] = useState(initialTxns)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all'|'credit'|'debit'>('all')
  const [catFilter, setCatFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [sortBy, setSortBy] = useState<'date'|'amount'>('date')
  const [page, setPage] = useState(1)
  const [editingId, setEditingId] = useState<string|null>(null)
  const [savingId, setSavingId] = useState<string|null>(null)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const PER_PAGE = 25

  const usedCats = useMemo(() => [...new Set(transactions.map(t => t.category))].sort(), [transactions])

  const filtered = useMemo(() => {
    let t = [...transactions]

    // Search
    if (search) {
      const q = search.toLowerCase()
      t = t.filter(x => x.name?.toLowerCase().includes(q) || x.category?.toLowerCase().includes(q))
    }

    // Type filter
    if (typeFilter === 'credit') t = t.filter(x => x.amount > 0 || x.type === 'credit')
    else if (typeFilter === 'debit') t = t.filter(x => x.amount < 0 || x.type === 'debit')

    // Category filter
    if (catFilter !== 'all') t = t.filter(x => x.category === catFilter)

    // Date filter
    if (dateFilter !== 'all' && dateFilter !== 'custom') {
      const { from, to } = getDateRange(dateFilter)
      if (from) t = t.filter(x => {
        const d = new Date(x.date)
        return d >= from && d <= (to || new Date())
      })
    } else if (dateFilter === 'custom' && customFrom && customTo) {
      const from = new Date(customFrom)
      const to = new Date(customTo)
      to.setHours(23,59,59,999)
      t = t.filter(x => {
        const d = new Date(x.date)
        return d >= from && d <= to
      })
    }

    // Sort
    t.sort((a, b) => sortBy === 'date'
      ? new Date(b.date).getTime() - new Date(a.date).getTime()
      : Math.abs(b.amount) - Math.abs(a.amount)
    )
    return t
  }, [transactions, search, typeFilter, catFilter, dateFilter, customFrom, customTo, sortBy])

  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const totalPages = Math.ceil(filtered.length / PER_PAGE)

  // Summary of filtered results
  const filteredIncome = filtered.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0)
  const filteredSpent = filtered.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)

  const changeCategory = async (txn: any, newCat: string) => {
    setSavingId(txn.id)

    // Update locally
    setTransactions(prev => prev.map(t => t.id === txn.id ? { ...t, category: newCat } : t))

    // Save rule to memory (persists for future uploads)
    saveRule(txn.name, newCat)

    // Save to Appwrite via API
    try {
      await fetch('/api/transactions/update-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: txn.id, category: newCat })
      })
      setSavedIds(prev => new Set([...prev, txn.id]))
      setTimeout(() => setSavedIds(prev => { const n = new Set(prev); n.delete(txn.id); return n }), 2000)
    } catch {}

    setSavingId(null)
    setEditingId(null)
  }

  const DATE_FILTERS = [
    { value: 'all', label: 'All Time' },
    { value: 'this-week', label: 'This Week' },
    { value: 'last-week', label: 'Last Week' },
    { value: 'this-month', label: 'This Month' },
    { value: 'last-month', label: 'Last Month' },
    { value: 'last-3-months', label: 'Last 3 Months' },
    { value: 'last-6-months', label: 'Last 6 Months' },
    { value: 'custom', label: 'Custom Range' },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-black text-white">Transactions</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>
          {transactions.length} total · Category changes are remembered for future uploads
        </p>
      </div>

      {/* Summary strip for filtered view */}
      {(typeFilter !== 'all' || catFilter !== 'all' || dateFilter !== 'all' || search) && (
        <div className="flex flex-wrap gap-3">
          <div className="px-4 py-2 rounded-xl text-sm font-semibold" style={{background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.2)',color:'#34d399'}}>
            ↑ ₹{filteredIncome.toLocaleString('en-IN',{maximumFractionDigits:0})} credited
          </div>
          <div className="px-4 py-2 rounded-xl text-sm font-semibold" style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.2)',color:'#f87171'}}>
            ↓ ₹{filteredSpent.toLocaleString('en-IN',{maximumFractionDigits:0})} debited
          </div>
          <div className="px-4 py-2 rounded-xl text-sm font-semibold" style={{background:'rgba(99,102,241,0.1)',border:'1px solid rgba(99,102,241,0.2)',color:'#818cf8'}}>
            {filtered.length} transactions
          </div>
          <button onClick={() => { setSearch(''); setTypeFilter('all'); setCatFilter('all'); setDateFilter('all'); setCustomFrom(''); setCustomTo(''); setPage(1) }}
            className="px-4 py-2 rounded-xl text-sm" style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-muted)'}}>
            Clear filters ✕
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3">
        {/* Row 1: Search + Type */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 flex-1 rounded-xl px-4 py-3" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <span style={{color:'var(--text-muted)'}}>🔍</span>
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search by name or category..."
              className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none" />
            {search && <button onClick={() => setSearch('')} className="text-gray-500 hover:text-white">✕</button>}
          </div>
          <div className="flex rounded-xl overflow-hidden shrink-0" style={{border:'1px solid var(--border)'}}>
            {(['all','credit','debit'] as const).map(f => (
              <button key={f} onClick={() => { setTypeFilter(f); setPage(1) }}
                className={`px-4 py-2.5 text-sm font-semibold capitalize transition-all ${typeFilter===f?'text-white':'text-gray-400 hover:text-white'}`}
                style={{background:typeFilter===f?'#6366f1':'var(--bg-card)'}}>
                {f === 'all' ? 'All' : f === 'credit' ? '↑ Credits' : '↓ Debits'}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Date + Category + Sort */}
        <div className="flex flex-wrap gap-3">
          {/* Date filter */}
          <select value={dateFilter} onChange={e => { setDateFilter(e.target.value); setPage(1) }}
            className="px-3 py-2.5 text-sm rounded-xl outline-none flex-1 min-w-[140px]"
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-primary)'}}>
            {DATE_FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>

          {/* Custom date range */}
          {dateFilter === 'custom' && (
            <>
              <input type="date" value={customFrom} onChange={e => { setCustomFrom(e.target.value); setPage(1) }}
                className="px-3 py-2.5 text-sm rounded-xl outline-none"
                style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-primary)'}} />
              <span className="flex items-center text-sm" style={{color:'var(--text-muted)'}}>to</span>
              <input type="date" value={customTo} onChange={e => { setCustomTo(e.target.value); setPage(1) }}
                className="px-3 py-2.5 text-sm rounded-xl outline-none"
                style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-primary)'}} />
            </>
          )}

          {/* Category filter */}
          <select value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}
            className="px-3 py-2.5 text-sm rounded-xl outline-none flex-1 min-w-[140px]"
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-primary)'}}>
            <option value="all">All Categories</option>
            {usedCats.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Sort */}
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}
            className="px-3 py-2.5 text-sm rounded-xl outline-none"
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',color:'var(--text-primary)'}}>
            <option value="date">Sort: Date</option>
            <option value="amount">Sort: Amount</option>
          </select>
        </div>
      </div>

      {/* Category memory notice */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs" style={{background:'rgba(99,102,241,0.08)',border:'1px solid rgba(99,102,241,0.2)',color:'#818cf8'}}>
        🧠 <strong>Smart Memory:</strong> When you change a category, it's remembered. Next time you upload a statement from the same merchant, the category is applied automatically.
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{border:'1px solid var(--border)'}}>
        <div className="overflow-x-auto">
          <table className="txn-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category <span style={{color:'var(--text-muted)',fontWeight:400}}>(click to edit)</span></th>
                <th>Channel</th>
                <th style={{textAlign:'right'}}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {paged.map(t => {
                const meta = CATEGORY_META[t.category] || CATEGORY_META['Other']
                const isDebit = t.amount < 0 || t.type === 'debit'
                const isSaving = savingId === t.id
                const isSaved = savedIds.has(t.id)
                return (
                  <tr key={t.id}>
                    <td className="text-xs whitespace-nowrap" style={{color:'var(--text-muted)'}}>
                      {new Date(t.date).toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'})}
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-xl flex items-center justify-center shrink-0 text-base" style={{background:meta.bg}}>{meta.icon}</div>
                        <p className="text-sm font-medium text-white truncate max-w-[200px]" title={t.name}>{t.name}</p>
                      </div>
                    </td>
                    <td>
                      {editingId === t.id ? (
                        <select autoFocus
                          defaultValue={t.category}
                          onChange={e => changeCategory(t, e.target.value)}
                          onBlur={() => setEditingId(null)}
                          className="text-xs rounded-lg px-2 py-1.5 outline-none"
                          style={{background:'var(--bg-secondary)',border:'1px solid var(--accent)',color:'var(--text-primary)'}}>
                          {ALL_CATS.map(c => (
                            <option key={c} value={c}>{CATEGORY_META[c]?.icon} {c}</option>
                          ))}
                        </select>
                      ) : (
                        <button onClick={() => setEditingId(t.id)}
                          className="cat-badge text-xs hover:opacity-80 hover:scale-105 transition-all cursor-pointer group"
                          style={{background:meta.bg,color:meta.color,borderColor:`${meta.color}30`}}>
                          {isSaving ? '⏳' : isSaved ? '✅' : meta.icon}
                          {' '}{t.category}
                          <span className="opacity-0 group-hover:opacity-60 transition-opacity text-xs ml-1">✏️</span>
                        </button>
                      )}
                    </td>
                    <td>
                      <span className="text-xs px-2 py-1 rounded-lg" style={{background:'var(--bg-secondary)',color:'var(--text-muted)',border:'1px solid var(--border)'}}>
                        {t.paymentChannel}
                      </span>
                    </td>
                    <td className="text-right">
                      <span className={`text-sm font-bold ${isDebit?'text-red-400':'text-green-400'}`}>
                        {isDebit?'-':'+'  }₹{Math.abs(t.amount).toLocaleString('en-IN',{maximumFractionDigits:2})}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-sm" style={{color:'var(--text-muted)'}}>
                    No transactions match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3" style={{borderTop:'1px solid var(--border)',background:'var(--bg-card)'}}>
            <p className="text-xs" style={{color:'var(--text-muted)'}}>
              Showing {(page-1)*PER_PAGE+1}–{Math.min(page*PER_PAGE,filtered.length)} of {filtered.length}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                className="btn-ghost text-xs py-1.5 px-3 disabled:opacity-40">← Prev</button>
              <span className="flex items-center text-sm font-semibold text-white px-3">{page}/{totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
                className="btn-ghost text-xs py-1.5 px-3 disabled:opacity-40">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
