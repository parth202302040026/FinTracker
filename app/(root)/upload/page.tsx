'use client'
import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { parseCSV, parseExcel, computeStats, CATEGORY_META } from '@/lib/parser'
import { extractAndParsePDF } from '@/lib/pdf-parser'
import { applyRules, saveRule, getRuleCount } from '@/lib/category-memory'

const BANKS = [
  {name:'HDFC Bank',steps:['NetBanking → Account Statement','Select date range','Download as CSV']},
  {name:'SBI',steps:['OnlineSBI → e-Statement','Select account & period','Download CSV/Excel']},
  {name:'ICICI Bank',steps:['iMobile/NetBanking','Account Statement','Download CSV']},
  {name:'Axis Bank',steps:['NetBanking → Account Summary','Download Statement','Choose CSV format']},
  {name:'Canara Bank',steps:['Net Banking → Accounts','Download Statement','Export as PDF or CSV']},
  {name:'Kotak Bank',steps:['Net Banking → Accounts','Statement Download','Export as XLS/CSV']},
]

export default function UploadPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processingMsg, setProcessingMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const [statement, setStatement] = useState<any>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [editCat, setEditCat] = useState<string|null>(null)

  const process = useCallback(async (file: File) => {
    setProcessing(true); setError(''); setStatement(null)
    try {
      let result: any
      const n = file.name.toLowerCase()

      if (n.endsWith('.pdf')) {
        setProcessingMsg('Reading PDF... extracting text from all pages')
        const buffer = await file.arrayBuffer()
        // PDF parsed directly
        result = await extractAndParsePDF(buffer, file.name)
      } else if (n.endsWith('.csv') || n.endsWith('.txt')) {
        setProcessingMsg('Parsing CSV...')
        result = parseCSV(await file.text(), file.name)
      } else if (n.endsWith('.xlsx') || n.endsWith('.xls') || n.endsWith('.ods')) {
        setProcessingMsg('Parsing Excel file...')
        const buffer = await file.arrayBuffer()
        result = await parseExcel(buffer, file.name)
      } else {
        throw new Error('Please upload a PDF, CSV, or Excel (.xlsx/.xls) file')
      }

      // Apply remembered category rules
      result.transactions = applyRules(result.transactions)
      if (result.transactions.length === 0) {
        throw new Error('No transactions found. Make sure this is a bank statement with transaction data.')
      }

      setStatement(result)
    } catch(e: any) {
      setError(e.message || 'Failed to parse file. Please try a different format.')
    } finally {
      setProcessing(false)
      setProcessingMsg('')
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files[0]; if(f) process(f)
  }, [process])

  const updateCat = (id: string, cat: string) => {
    saveRule(id, cat)
    setStatement((prev: any) => prev ? {
      ...prev,
      transactions: prev.transactions.map((t: any) => t.id===id ? {...t, category:cat} : t)
    } : null)
  }

  const save = async () => {
    if (!statement) return
    setSaving(true)
    try {
      const res = await fetch('/api/transactions/save', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          transactions: statement.transactions,
          statementMeta: { bankName: statement.bankName, accountNumber: statement.accountNumber }
        }),
      })
      if (res.ok) { setSaved(true); setTimeout(() => router.push('/dashboard'), 1500) }
      else setError('Save failed. Please try again.')
    } catch { setError('Save failed.') }
    finally { setSaving(false) }
  }

  const stats = statement ? computeStats(statement.transactions) : null

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto flex flex-col gap-8">
      <div>
        <h1 className="text-2xl lg:text-3xl font-black text-white">Upload Statement</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>
          Upload your bank statement — PDF, CSV, or Excel — auto-parsed and categorized
        </p>
      </div>

      {/* Upload Zone */}
      {!statement && (
        <>
          <div
            onDragOver={e=>{e.preventDefault();setDragging(true)}}
            onDragLeave={()=>setDragging(false)}
            onDrop={handleDrop}
            onClick={()=>fileRef.current?.click()}
            className={`upload-zone p-12 flex flex-col items-center gap-5 text-center ${dragging?'dragging':''}`}
          >
            <input ref={fileRef} type="file" accept=".pdf,.csv,.xlsx,.xls,.ods,.txt"
              onChange={e=>{const f=e.target.files?.[0]; if(f) process(f)}} className="hidden" />

            {processing ? (
              <>
                <div className="size-16 rounded-2xl flex items-center justify-center" style={{background:'rgba(99,102,241,0.15)'}}>
                  <div className="size-8 border-2 rounded-full animate-spin" style={{borderColor:'rgba(99,102,241,0.3)',borderTopColor:'#6366f1'}} />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">Parsing your statement...</p>
                  <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>{processingMsg || 'Auto-detecting format · Categorizing transactions'}</p>
                </div>
              </>
            ) : (
              <>
                <div className="size-20 rounded-3xl flex items-center justify-center text-4xl float"
                  style={{background:'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15))'}}>📊</div>
                <div>
                  <p className="text-xl font-bold text-white">Drop your bank statement here</p>
                  <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Click to browse · PDF, CSV, Excel supported</p>
                </div>
                {/* Format badges */}
                <div className="flex gap-2 flex-wrap justify-center">
                  {[
                    {fmt:'PDF', icon:'📄', desc:'Canara, SBI, HDFC etc.'},
                    {fmt:'CSV', icon:'📊', desc:'Most banks'},
                    {fmt:'XLSX', icon:'📗', desc:'Excel format'},
                  ].map(f=>(
                    <div key={f.fmt} className="flex items-center gap-2 px-4 py-2 rounded-xl"
                      style={{background:'rgba(99,102,241,0.1)',border:'1px solid rgba(99,102,241,0.2)'}}>
                      <span>{f.icon}</span>
                      <div className="text-left">
                        <p className="text-xs font-bold" style={{color:'#818cf8'}}>{f.fmt}</p>
                        <p className="text-xs" style={{color:'var(--text-muted)'}}>{f.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs"
                  style={{background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.2)',color:'#34d399'}}>
                  🔒 Files processed locally — never uploaded to any server
                </div>
              </>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-xl flex gap-3 items-start"
              style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)'}}>
              <span className="text-xl">❌</span>
              <div>
                <p className="text-sm font-semibold text-red-400">{error}</p>
                <button onClick={()=>setError('')} className="text-xs text-red-400/70 underline mt-1">Try again</button>
              </div>
            </div>
          )}

          {/* How to export */}
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-1">How to export from your bank</h3>
            <p className="text-xs mb-4" style={{color:'var(--text-muted)'}}>
              For Canara Bank ePassbook PDF — just upload the PDF directly! No need to convert.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {BANKS.map(b=>(
                <div key={b.name} className="p-4 rounded-xl" style={{background:'var(--bg-secondary)',border:'1px solid var(--border)'}}>
                  <p className="text-sm font-bold text-white mb-2">{b.name}</p>
                  <ol className="flex flex-col gap-1">
                    {b.steps.map((s,i)=>(
                      <li key={i} className="text-xs flex gap-1.5" style={{color:'var(--text-secondary)'}}>
                        <span className="font-bold shrink-0" style={{color:'var(--accent)'}}>{i+1}.</span>{s}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Results */}
      {statement && stats && (
        <div className="flex flex-col gap-5 slide-up">
          {/* Success banner */}
          <div className="flex items-center justify-between p-4 rounded-2xl"
            style={{background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.25)'}}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">✅</span>
              <div>
                <p className="font-bold text-green-400">
                  {statement.transactions.length} transactions parsed · {statement.bankName}
                </p>
                <p className="text-xs mt-0.5 text-green-400/70">
                  Account ****{statement.accountNumber?.slice(-4)||'XXXX'} ·
                  Auto-categorized into {Object.keys(stats.byCategory).length} categories ·
                  Click any category to change it
                </p>
              </div>
            </div>
            <button onClick={()=>{setStatement(null);setSaved(false)}} className="btn-ghost text-xs py-2 px-3">
              Upload another
            </button>
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {label:'Total Income',val:`₹${stats.totalIncome.toLocaleString('en-IN',{maximumFractionDigits:0})}`,
               color:'rgba(16,185,129,0.1)',text:'#34d399',border:'rgba(16,185,129,0.2)'},
              {label:'Total Spent',val:`₹${stats.totalSpent.toLocaleString('en-IN',{maximumFractionDigits:0})}`,
               color:'rgba(239,68,68,0.1)',text:'#f87171',border:'rgba(239,68,68,0.2)'},
              {label:'Net Savings',val:`₹${Math.abs(stats.totalIncome-stats.totalSpent).toLocaleString('en-IN',{maximumFractionDigits:0})}`,
               color:'rgba(99,102,241,0.1)',text:'#818cf8',border:'rgba(99,102,241,0.2)'},
              {label:'Savings Rate',val:`${Math.max(0,stats.savingsRate).toFixed(1)}%`,
               color:stats.savingsRate>=20?'rgba(16,185,129,0.1)':'rgba(245,158,11,0.1)',
               text:stats.savingsRate>=20?'#34d399':'#fbbf24',
               border:stats.savingsRate>=20?'rgba(16,185,129,0.2)':'rgba(245,158,11,0.2)'},
            ].map(s=>(
              <div key={s.label} className="p-4 rounded-2xl" style={{background:s.color,border:`1px solid ${s.border}`}}>
                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{color:'var(--text-muted)'}}>{s.label}</p>
                <p className="text-xl font-black" style={{color:s.text}}>{s.val}</p>
              </div>
            ))}
          </div>

          {/* Category breakdown */}
          <div className="p-5 rounded-2xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
            <h3 className="font-bold text-white mb-4">Spending by Category</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(stats.byCategory).sort(([,a],[,b])=>(b as number)-(a as number)).slice(0,8).map(([cat,amount])=>{
                const pct = stats.totalSpent>0 ? Math.round((amount as number)/stats.totalSpent*100) : 0
                const meta = CATEGORY_META[cat]||CATEGORY_META['Other']
                return (
                  <div key={cat} className="flex items-center gap-3 p-3 rounded-xl"
                    style={{background:'var(--bg-secondary)',border:'1px solid var(--border)'}}>
                    <div className="size-9 rounded-xl flex items-center justify-center text-lg shrink-0" style={{background:meta.bg}}>{meta.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-semibold text-white">{cat}</span>
                        <span className="text-sm font-bold" style={{color:meta.color}}>
                          ₹{(amount as number).toLocaleString('en-IN',{maximumFractionDigits:0})}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full" style={{background:'var(--border)'}}>
                        <div className="h-1.5 rounded-full" style={{width:`${pct}%`,background:meta.color}} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Transaction table with editable categories */}
          <div className="rounded-2xl overflow-hidden" style={{border:'1px solid var(--border)'}}>
            <div className="p-4 flex items-center justify-between"
              style={{background:'var(--bg-card)',borderBottom:'1px solid var(--border)'}}>
              <div>
                <p className="font-bold text-white">Transactions
                  <span className="text-sm font-normal ml-2" style={{color:'var(--text-muted)'}}>
                    ({statement.transactions.length} total · all shown · click category to edit)
                  </span>
                </p>
                <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>
                  Click any category badge to change it ✏️
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="txn-table">
                <thead><tr>
                  <th>Date</th><th>Description</th><th>Category</th><th style={{textAlign:'right'}}>Amount</th>
                </tr></thead>
                <tbody>
                  {statement.transactions.map((t: any) => {
                    const meta = CATEGORY_META[t.category]||CATEGORY_META['Other']
                    const isDebit = t.amount < 0 || t.type === 'debit'
                    return (
                      <tr key={t.id}>
                        <td className="text-xs whitespace-nowrap" style={{color:'var(--text-muted)'}}>
                          {new Date(t.date).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})}
                        </td>
                        <td>
                          <p className="text-sm font-medium text-white max-w-xs truncate" title={t.name}>{t.name}</p>
                        </td>
                        <td>
                          {/* Editable category */}
                          {editCat === t.id ? (
                            <select autoFocus
                              onBlur={()=>setEditCat(null)}
                              value={t.category}
                              onChange={e=>{updateCat(t.id, e.target.value); setEditCat(null)}}
                              className="text-xs rounded-lg px-2 py-1.5 outline-none cursor-pointer"
                              style={{background:'var(--bg-secondary)',border:'1px solid var(--accent)',color:'var(--text-primary)'}}>
                              {Object.keys(CATEGORY_META).map(c=>(
                                <option key={c} value={c}>{CATEGORY_META[c].icon} {c}</option>
                              ))}
                            </select>
                          ) : (
                            <button
                              onClick={()=>setEditCat(t.id)}
                              title="Click to change category"
                              className="cat-badge text-xs hover:opacity-80 hover:scale-105 transition-all cursor-pointer"
                              style={{background:meta.bg,color:meta.color,borderColor:`${meta.color}30`}}>
                              {meta.icon} {t.category} <span style={{color:meta.color,opacity:0.6}}>✏️</span>
                            </button>
                          )}
                        </td>
                        <td className="text-right">
                          <span className={`text-sm font-bold ${isDebit?'text-red-400':'text-green-400'}`}>
                            {isDebit?'-':'+'  }₹{Math.abs(t.amount).toLocaleString('en-IN',{maximumFractionDigits:2})}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Save button */}
          {saved ? (
            <div className="flex items-center justify-center gap-3 p-4 rounded-2xl"
              style={{background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.2)'}}>
              <span className="text-2xl">✅</span>
              <p className="font-bold text-green-400">Saved! Redirecting to dashboard...</p>
            </div>
          ) : (
            <button onClick={save} disabled={saving} className="btn-primary py-4 text-base flex items-center justify-center gap-2">
              {saving
                ? <><span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving...</>
                : '💾 Save & View Dashboard →'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
