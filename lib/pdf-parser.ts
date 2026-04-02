import { ParsedStatement, ParsedTransaction, categorize } from './parser'

function amt(v: string): number {
  if (!v) return 0
  return parseFloat(v.replace(/[₹,\s]/g, '').trim()) || 0
}

function parseIndianDate(v: string): string {
  const m = v.trim().match(/^(\d{2})[-\/](\d{2})[-\/](\d{4})$/)
  if (m) {
    const dt = new Date(`${m[3]}-${m[2]}-${m[1]}`)
    if (!isNaN(dt.getTime())) return dt.toISOString()
  }
  return new Date().toISOString()
}

function cleanDescription(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim()
  const upi = s.match(/UPI\/(CR|DR)\/\d+\/([^\/\s]+)/i)
  if (upi) {
    const merchant = upi[2].replace(/\*/g, '').trim()
    return (upi[1].toUpperCase() === 'CR' ? 'Received from ' : 'Paid to ') + merchant
  }
  if (/NACH/i.test(s)) {
    const m = s.match(/NACH\s+([A-Z0-9]+)/i)
    return m ? `Auto-debit: ${m[1]}` : 'NACH Auto-debit'
  }
  if (/ATM.?CASH/i.test(s)) return 'ATM Cash Withdrawal'
  const imps = s.match(/INET-IMPS-CR\/([^\/]+)/i)
  if (imps) return `Received: ${imps[1].trim()}`
  if (/SMS.?CHARGES/i.test(s)) return 'SMS Charges'
  if (/BANK.?CHARGES/i.test(s)) return 'Bank Charges'
  return s.slice(0, 70)
}

function detectChannel(n: string): string {
  const u = n.toUpperCase()
  if (u.includes('UPI')) return 'UPI'
  if (u.includes('IMPS') || u.includes('INET')) return 'IMPS'
  if (u.includes('NEFT')) return 'NEFT'
  if (u.includes('RTGS')) return 'RTGS'
  if (u.includes('ATM')) return 'ATM'
  if (u.includes('NACH')) return 'Auto-debit'
  return 'Online'
}

// After PDF.js extracts text, items come out per-word/per-chunk
// We need to reconstruct lines and find transactions
export function parsePDFFromContent(pages: { text: string }[]): ParsedStatement {
  const fullText = pages.map(p => p.text).join('\n')

  // Detect bank
  let bankName = 'Your Bank'
  const fl = fullText.toLowerCase()
  if (fl.includes('canara')) bankName = 'Canara Bank'
  else if (fl.includes('hdfc')) bankName = 'HDFC Bank'
  else if (fl.includes('state bank') || fl.includes('sbi')) bankName = 'State Bank of India'
  else if (fl.includes('icici')) bankName = 'ICICI Bank'
  else if (fl.includes('axis')) bankName = 'Axis Bank'
  else if (fl.includes('kotak')) bankName = 'Kotak Mahindra Bank'
  else if (fl.includes('yes bank')) bankName = 'Yes Bank'
  else if (fl.includes('punjab national') || fl.includes('pnb')) bankName = 'Punjab National Bank'

  const accMatch = fullText.match(/A\/c\s+([X\d]{8,20})/i)
  const accountNumber = accMatch ? accMatch[1] : 'XXXX'

  const obMatch = fullText.match(/Opening\s+Balance\s+([\d,]+\.?\d*)/i)
  const cbMatch = fullText.match(/Closing\s+Balance\s+([\d,]+\.?\d*)/i)
  const openingBalance = obMatch ? amt(obMatch[1]) : 0
  const closingBalance = cbMatch ? amt(cbMatch[1]) : 0

  // ── STRATEGY: scan full text for date patterns ──────────────────────────
  // After PDF.js, text can be on same line or split across lines
  // We use the full concatenated text and find all date-anchored blocks

  // Replace newlines with spaces for scanning, but keep structure
  // Find all occurrences of DD-MM-YYYY in the text
  const dateRe = /(\d{2}-\d{2}-\d{4})/g
  const amtRe = /([\d,]+\.\d{2})/g

  // Find positions of all dates
  const dateMatches: { index: number; date: string }[] = []
  let dm: RegExpExecArray | null
  while ((dm = dateRe.exec(fullText)) !== null) {
    dateMatches.push({ index: dm.index, date: dm[1] })
  }

  const transactions: ParsedTransaction[] = []

  for (let d = 0; d < dateMatches.length; d++) {
    const start = dateMatches[d].index
    const end = d + 1 < dateMatches.length ? dateMatches[d + 1].index : fullText.length
    let block = fullText.slice(start, end)

    // Remove the date itself from the block text
    block = block.replace(dateMatches[d].date, '').trim()

    // Remove Chq: lines, page markers, headers
    block = block
      .replace(/Chq:\s*[\d\w]*/gi, '')
      .replace(/page\s+\d+/gi, '')
      .replace(/\b(Date|Particulars|Deposits|Withdrawals|Balance)\b/gi, '')
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    // Extract all amounts from this block
    const amounts: number[] = []
    let am: RegExpExecArray | null
    const blockAmtRe = /([\d,]+\.\d{2})/g
    while ((am = blockAmtRe.exec(block)) !== null) {
      amounts.push(amt(am[1]))
    }

    if (amounts.length === 0) continue

    // Remove amounts from narration
    const narration = block.replace(/([\d,]+\.\d{2})/g, '').replace(/\s+/g, ' ').trim()

    // Skip if no real narration (just page headers etc.)
    if (!narration || narration.length < 3) continue

    // Skip disclaimer/header blocks
    if (/disclaimer|ombudsman|beware|phishing|computer output|end of statement/i.test(narration)) continue
    if (/customer id|branch code|product code|ifsc/i.test(narration)) continue

    // Determine deposit vs withdrawal
    let deposits = 0
    let withdrawals = 0
    const isCredit = /UPI\/CR|INET-IMPS-CR|\/CR\/|IMPS-CR/i.test(narration)
    const isDebit = /UPI\/DR|ATM.?CASH|NACH|\/DR\/|SMS.?CHARGES|BANK.?CHARGES/i.test(narration)

    if (amounts.length >= 2) {
      // Last amount is usually balance, second-to-last is transaction amount
      const txnAmt = amounts[amounts.length - 2]
      if (isCredit) deposits = txnAmt
      else if (isDebit) withdrawals = txnAmt
      else {
        // Guess from context: if balance went up it's credit
        const balance = amounts[amounts.length - 1]
        const prevBalance = amounts.length >= 3 ? amounts[amounts.length - 3] : openingBalance
        if (balance > prevBalance) deposits = txnAmt
        else withdrawals = txnAmt
      }
    } else if (amounts.length === 1) {
      if (isCredit) deposits = amounts[0]
      else withdrawals = amounts[0]
    }

    if (deposits === 0 && withdrawals === 0) continue

    const amount = deposits > 0 ? deposits : -withdrawals
    const description = cleanDescription(narration)

    transactions.push({
      id: `pdf-${transactions.length}-${Date.now()}`,
      date: parseIndianDate(dateMatches[d].date),
      name: description,
      amount,
      type: deposits > 0 ? 'credit' : 'debit',
      category: categorize(narration),
      paymentChannel: detectChannel(narration),
      pending: false,
    })
  }

  return {
    accountName: `${bankName} Account`,
    accountNumber,
    bankName,
    currency: 'INR',
    transactions: transactions
      .filter(t => t.name.length > 2)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    openingBalance,
    closingBalance,
  }
}

// Load PDF.js from CDN and extract text
export async function extractAndParsePDF(
  buffer: ArrayBuffer,
  _fileName: string
): Promise<ParsedStatement> {
  return new Promise((resolve, reject) => {
    const loadScript = (src: string) => new Promise<void>((res, rej) => {
      if ((window as any).pdfjsLib) { res(); return }
      const existing = document.querySelector(`script[src="${src}"]`)
      if (existing) { 
        // Wait for it to load
        const check = setInterval(() => {
          if ((window as any).pdfjsLib) { clearInterval(check); res() }
        }, 100)
        return
      }
      const s = document.createElement('script')
      s.src = src
      s.onload = () => res()
      s.onerror = () => rej(new Error('Failed to load PDF.js — check your internet connection'))
      document.head.appendChild(s)
    })

    loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js')
      .then(async () => {
        const pdfjsLib = (window as any).pdfjsLib
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'

        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise
        const pages: { text: string }[] = []

        for (let p = 1; p <= pdf.numPages; p++) {
          const page = await pdf.getPage(p)
          const content = await page.getTextContent()

          // Reconstruct lines by grouping items with similar Y coordinates
          const yGroups: Map<number, { x: number; str: string }[]> = new Map()

          for (const item of content.items as any[]) {
            if (!item.str?.trim()) continue
            // Round Y to nearest 2px to group same-line items
            const y = Math.round(item.transform[5] / 2) * 2
            const x = item.transform[4]
            if (!yGroups.has(y)) yGroups.set(y, [])
            yGroups.get(y)!.push({ x, str: item.str })
          }

          // Sort top to bottom, left to right within each line
          const sortedYs = Array.from(yGroups.keys()).sort((a, b) => b - a)
          const lineTexts: string[] = []

          for (const y of sortedYs) {
            const items = yGroups.get(y)!.sort((a, b) => a.x - b.x)
            const line = items.map(i => i.str).join(' ').trim()
            if (line) lineTexts.push(line)
          }

          pages.push({ text: lineTexts.join('\n') })
        }

        const result = parsePDFFromContent(pages)

        if (result.transactions.length === 0) {
          reject(new Error('No transactions found in PDF. The parser could not detect transaction data. Try exporting as CSV from your bank\'s net banking.'))
        } else {
          resolve(result)
        }
      })
      .catch(reject)
  })
}
