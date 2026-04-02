export interface ParsedTransaction {
  id: string; date: string; name: string; amount: number;
  type: 'credit' | 'debit'; category: string; paymentChannel: string;
  balance?: number; pending: boolean; accountId?: string;
}
export interface ParsedStatement {
  accountName: string; accountNumber: string; bankName: string;
  transactions: ParsedTransaction[]; openingBalance: number;
  closingBalance: number; currency: string;
}

export const CATEGORY_META: Record<string, { icon: string; color: string; bg: string }> = {
  'Food & Dining':     { icon: '🍔', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  'Travel':            { icon: '✈️', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
  'Shopping':          { icon: '🛍️', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  'Entertainment':     { icon: '🎬', color: '#ec4899', bg: 'rgba(236,72,153,0.12)' },
  'Bills & Utilities': { icon: '⚡', color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
  'Healthcare':        { icon: '💊', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  'Education':         { icon: '📚', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  'Investment':        { icon: '📈', color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  'Income':            { icon: '💰', color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
  'Salary':            { icon: '🏦', color: '#34d399', bg: 'rgba(52,211,153,0.12)' },
  'Transfer':          { icon: '↔️', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
  'Cash':              { icon: '💵', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  'Rent & Housing':    { icon: '🏠', color: '#a78bfa', bg: 'rgba(167,139,250,0.12)' },
  'Other':             { icon: '📦', color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
}

export function categorize(narration: string): string {
  const n = narration.toLowerCase()
  if (/salary|sal cr|payroll|wages|stipend/.test(n)) return 'Salary'
  if (/swiggy|zomato|blinkit|bigbasket|zepto|grofers|dunzo|restaurant|cafe|dhaba|pizza|burger|kfc|mcdonalds|dominos|starbucks|chai|food|meal|grocery|amul|milkbasket/.test(n)) return 'Food & Dining'
  if (/uber|ola|rapido|namma metro|bmtc|metro|irctc|railway|train|indigo|spicejet|airindia|goair|vistara|airport|toll|petrol|fuel|bpcl|iocl|hpcl|flight|bus|cab/.test(n)) return 'Travel'
  if (/amazon|flipkart|myntra|ajio|meesho|nykaa|tata cliq|snapdeal|reliance|dmart|bigbazaar|shoppers|lifestyle|westside|zara|h&m|decathlon|boat|samsung|apple|xiaomi/.test(n)) return 'Shopping'
  if (/netflix|hotstar|prime video|spotify|jiosaavn|gaana|bookmyshow|pvr|inox|film|movie|gaming|steam|playstore|youtube premium/.test(n)) return 'Entertainment'
  if (/electricity|bescom|msedcl|tpddl|water board|gas|cylinder|hp gas|indane|bharat gas|airtel|jio|vodafone|vi |bsnl|broadband|recharge|dth|tatasky|sun direct|dish tv|insurance/.test(n)) return 'Bills & Utilities'
  if (/apollo|medplus|netmeds|1mg|pharmeasy|hospital|clinic|doctor|practo|medicine|pharmacy|pathlab|dental|optical|health/.test(n)) return 'Healthcare'
  if (/udemy|coursera|byju|unacademy|college|university|school|tuition|course|exam fee|book store/.test(n)) return 'Education'
  if (/zerodha|groww|upstox|mutual fund|sip|nps|ppf|elss|lic premium|shares|demat|investment|fd|fixed deposit/.test(n)) return 'Investment'
  if (/rent|house rent|pg rent|flat rent|accommodation|society maintenance|housing/.test(n)) return 'Rent & Housing'
  if (/atm|cash withdrawal|cdm/.test(n)) return 'Cash'
  if (/upi|neft|rtgs|imps|transfer|trf|sent to|received from|payment to|pay/.test(n)) return 'Transfer'
  if (/credit|interest|dividend|bonus|refund|cashback/.test(n)) return 'Income'
  return 'Other'
}

function detectChannel(n: string): string {
  const l = n.toLowerCase()
  if (l.includes('upi')) return 'UPI'
  if (l.includes('neft')) return 'NEFT'
  if (l.includes('imps')) return 'IMPS'
  if (l.includes('rtgs')) return 'RTGS'
  if (l.includes('atm')) return 'ATM'
  if (/pos|card|swipe/.test(l)) return 'Card'
  if (/nach|autopay|ecs|auto debit/.test(l)) return 'Auto-debit'
  return 'Online'
}

function amt(v: string): number {
  if (!v) return 0
  return parseFloat(v.toString().replace(/[₹,\s]/g,'').replace(/Dr|Cr/gi,'').trim()) || 0
}

function parseDate(v: string): string {
  if (!v) return new Date().toISOString()
  const s = v.toString().trim()
  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const m = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/)
  if (m) {
    const [,d,mo,y] = m
    const year = y.length===2 ? `20${y}` : y
    const dt = new Date(`${year}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`)
    if (!isNaN(dt.getTime())) return dt.toISOString()
  }
  const dt = new Date(s)
  return isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString()
}

function parseCSVLine(line: string): string[] {
  const res: string[] = []; let cur = ''; let q = false
  for (const c of line) {
    if (c==='"') q=!q
    else if (c===',' && !q) { res.push(cur); cur='' }
    else cur+=c
  }
  res.push(cur); return res
}

function detectBank(fname: string, content: string): string {
  const f=fname.toLowerCase(), c=content.toLowerCase().slice(0,600)
  if (f.includes('hdfc')||c.includes('hdfc bank')) return 'HDFC Bank'
  if (f.includes('sbi')||c.includes('state bank')) return 'State Bank of India'
  if (f.includes('icici')||c.includes('icici bank')) return 'ICICI Bank'
  if (f.includes('axis')||c.includes('axis bank')) return 'Axis Bank'
  if (f.includes('kotak')||c.includes('kotak')) return 'Kotak Mahindra Bank'
  if (f.includes('yes')||c.includes('yes bank')) return 'Yes Bank'
  if (f.includes('pnb')||c.includes('punjab national')) return 'Punjab National Bank'
  if (f.includes('canara')||c.includes('canara bank')) return 'Canara Bank'
  if (f.includes('bob')||c.includes('bank of baroda')) return 'Bank of Baroda'
  return 'Your Bank'
}

export function parseCSV(csvText: string, fileName: string): ParsedStatement {
  const lines = csvText.split('\n').map(l=>l.trim()).filter(Boolean)
  const bankName = detectBank(fileName, csvText)
  let headerIdx = 0

  for (let i=0; i<Math.min(lines.length,20); i++) {
    const l = lines[i].toLowerCase()
    if ((l.includes('date')||l.includes('narration')||l.includes('description')||l.includes('particulars')) &&
        (l.includes('debit')||l.includes('credit')||l.includes('amount')||l.includes('withdrawal'))) {
      headerIdx=i; break
    }
  }

  const headers = parseCSVLine(lines[headerIdx])
  const transactions: ParsedTransaction[] = []
  let openingBalance=0, accountNumber=''

  for (let i=0;i<headerIdx;i++) {
    const l=lines[i]
    const am = l.match(/(?:account|a\/c|acct)[^\d]*(\d{6,20})/i)
    if (am) accountNumber=am[1]
    const ob = l.match(/opening balance[^\d₹]*([\d,]+\.?\d*)/i)
    if (ob) openingBalance=amt(ob[1])
  }

  const getField = (row: Record<string,string>, patterns: string[]) => {
    const k = Object.keys(row).find(k=>patterns.some(p=>k.toLowerCase().includes(p)))
    return k ? row[k]?.toString().trim() : ''
  }

  for (let i=headerIdx+1;i<lines.length;i++) {
    const values = parseCSVLine(lines[i])
    if (values.length < 2) continue
    const row: Record<string,string> = {}
    headers.forEach((h,idx) => { row[h.trim()] = values[idx]||'' })

    const dateStr = getField(row,['date','txn date','value date','transaction date','posting'])
    const narration = getField(row,['description','narration','particulars','remarks','details','transaction'])
    const debitStr = getField(row,['debit','withdrawal','dr amount','debit amount','withdraw'])
    const creditStr = getField(row,['credit','deposit','cr amount','credit amount'])
    const amountStr = getField(row,['amount'])
    const balanceStr = getField(row,['balance','closing balance','running balance','available'])

    if (!dateStr && !narration) continue

    let amount=0, type: 'credit'|'debit'='debit'
    if (debitStr && amt(debitStr)>0) { amount=-amt(debitStr); type='debit' }
    else if (creditStr && amt(creditStr)>0) { amount=amt(creditStr); type='credit' }
    else if (amountStr) {
      const raw=amountStr.toString()
      if (raw.toLowerCase().includes('dr')||raw.startsWith('-')) { amount=-Math.abs(amt(amountStr)); type='debit' }
      else { amount=amt(amountStr); type=amount<0?'debit':'credit' }
    }
    if (amount===0 && !narration) continue

    const name = narration||'Transaction'
    transactions.push({
      id: `txn-${i}-${Date.now()}`,
      date: parseDate(dateStr),
      name: name.slice(0,100),
      amount, type,
      category: categorize(name),
      paymentChannel: detectChannel(name),
      balance: balanceStr ? amt(balanceStr) : undefined,
      pending: false,
    })
  }

  const closingBalance = transactions.length>0 && transactions[transactions.length-1].balance
    ? transactions[transactions.length-1].balance!
    : transactions.reduce((s,t)=>s+t.amount, openingBalance)

  return {
    accountName: `${bankName} Account`,
    accountNumber: accountNumber||'XXXX',
    bankName, currency: 'INR',
    transactions: transactions.sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime()),
    openingBalance, closingBalance,
  }
}

// Excel parser using SheetJS CDN (client-side only, no npm package needed)
export async function parseExcel(buffer: ArrayBuffer, fileName: string): Promise<ParsedStatement> {
  // Dynamically load SheetJS from CDN to avoid npm vulnerability
  return new Promise((resolve, reject) => {
    if ((window as any).XLSX) {
      const wb = (window as any).XLSX.read(buffer, { type: 'array', cellDates: true })
      const csv = (window as any).XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]])
      resolve(parseCSV(csv, fileName))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
    script.onload = () => {
      try {
        const wb = (window as any).XLSX.read(buffer, { type: 'array', cellDates: true })
        const csv = (window as any).XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]])
        resolve(parseCSV(csv, fileName))
      } catch (e) { reject(e) }
    }
    script.onerror = () => reject(new Error('Failed to load Excel parser'))
    document.head.appendChild(script)
  })
}

export function computeStats(transactions: ParsedTransaction[]) {
  const credits = transactions.filter(t=>t.amount>0)
  const debits = transactions.filter(t=>t.amount<0)
  const totalIncome = credits.reduce((s,t)=>s+t.amount,0)
  const totalSpent = debits.reduce((s,t)=>s+Math.abs(t.amount),0)
  const savingsRate = totalIncome>0 ? ((totalIncome-totalSpent)/totalIncome)*100 : 0

  const byCategory: Record<string,number> = {}
  debits.forEach(t => { byCategory[t.category]=(byCategory[t.category]||0)+Math.abs(t.amount) })

  const byMonth: Record<string,{income:number;spent:number}> = {}
  transactions.forEach(t => {
    const month = new Date(t.date).toLocaleString('en-IN',{month:'short',year:'numeric'})
    if (!byMonth[month]) byMonth[month]={income:0,spent:0}
    if (t.amount>0) byMonth[month].income+=t.amount
    else byMonth[month].spent+=Math.abs(t.amount)
  })

  const byWeek: Record<string,number> = {}
  debits.forEach(t => {
    const d = new Date(t.date)
    const week = `Week ${Math.ceil(d.getDate()/7)} ${d.toLocaleString('en-IN',{month:'short'})}`
    byWeek[week]=(byWeek[week]||0)+Math.abs(t.amount)
  })

  return {
    totalIncome, totalSpent, savingsRate,
    byCategory, byMonth, byWeek,
    txnCount: transactions.length,
    creditCount: credits.length,
    debitCount: debits.length
  }
}
