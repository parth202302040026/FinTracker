// Category Memory — remembers user's manual category changes
// Stored in localStorage, applied automatically on next upload

export interface CategoryRule {
  keyword: string      // merchant name or keyword to match
  category: string     // category to assign
  updatedAt: string
}

const KEY = 'fintracker-category-rules'

export function loadRules(): CategoryRule[] {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? JSON.parse(saved) : []
  } catch { return [] }
}

export function saveRule(transactionName: string, category: string) {
  try {
    const rules = loadRules()
    // Extract the meaningful keyword (merchant name)
    const keyword = transactionName
      .replace(/^(Paid to|Received from|Auto-debit:|Received:)\s+/i, '')
      .trim()
      .toLowerCase()

    if (!keyword || keyword.length < 2) return

    // Update or add rule
    const existing = rules.findIndex(r => r.keyword === keyword)
    const rule: CategoryRule = { keyword, category, updatedAt: new Date().toISOString() }

    if (existing >= 0) rules[existing] = rule
    else rules.push(rule)

    // Keep last 200 rules
    const trimmed = rules.slice(-200)
    localStorage.setItem(KEY, JSON.stringify(trimmed))
  } catch {}
}

export function applyRules(transactions: any[]): any[] {
  try {
    const rules = loadRules()
    if (rules.length === 0) return transactions

    return transactions.map(t => {
      const name = (t.name || '').toLowerCase()
      const match = rules.find(r => name.includes(r.keyword) || r.keyword.includes(name.split(' ')[0]))
      if (match) return { ...t, category: match.category }
      return t
    })
  } catch { return transactions }
}

export function getRuleCount(): number {
  return loadRules().length
}

export function clearRules() {
  localStorage.removeItem(KEY)
}
