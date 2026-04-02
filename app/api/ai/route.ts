import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'edge'

function buildContext(data: any): string {
  const { transactions = [], userName = '', totalBalance = 0 } = data
  const categorySpend: Record<string, number> = {}
  const merchantSpend: Record<string, number> = {}
  let income = 0, spent = 0

  transactions.forEach((t: any) => {
    const isDebit = t.amount < 0 || t.type === 'debit'
    const a = Math.abs(t.amount)
    if (isDebit) {
      spent += a
      categorySpend[t.category] = (categorySpend[t.category] || 0) + a
      const merchant = t.name?.replace(/^(Paid to|Received from)\s+/i, '').split('/')[0].trim()
      if (merchant) merchantSpend[merchant] = (merchantSpend[merchant] || 0) + a
    } else income += a
  })

  const topCats = Object.entries(categorySpend).sort(([, a], [, b]) => b - a).slice(0, 6)
    .map(([n, a]) => `${n}: ₹${(a as number).toFixed(0)}`).join(', ')
  const topMerchants = Object.entries(merchantSpend).sort(([, a], [, b]) => b - a).slice(0, 5)
    .map(([n, a]) => `${n}: ₹${(a as number).toFixed(0)}`).join(', ')
  const recentTxns = transactions.slice(0, 12).map((t: any) =>
    `${t.name}: ${t.amount < 0 ? '-' : '+'}₹${Math.abs(t.amount).toFixed(0)} (${t.category})`
  ).join('\n')
  const savingsRate = income > 0 ? ((income - spent) / income * 100).toFixed(1) : '0'

  return `User: ${userName}
Total Balance: ₹${totalBalance.toFixed(0)}
Income: ₹${income.toFixed(0)} | Spent: ₹${spent.toFixed(0)} | Savings Rate: ${savingsRate}%
Top Categories: ${topCats}
Top Merchants: ${topMerchants}
Recent Transactions:
${recentTxns}`
}

// Smart rule-based fallback — works without any API key
function smartFallback(msg: string, data: any): string {
  const { transactions = [], totalBalance = 0 } = data
  const lower = msg.toLowerCase()

  const categorySpend: Record<string, number> = {}
  const merchantSpend: Record<string, number> = {}
  let income = 0, spent = 0

  transactions.forEach((t: any) => {
    const isDebit = t.amount < 0 || t.type === 'debit'
    const a = Math.abs(t.amount)
    if (isDebit) {
      spent += a
      categorySpend[t.category] = (categorySpend[t.category] || 0) + a
      const m = t.name?.replace(/^(Paid to|Received from)\s+/i, '').trim()
      if (m) merchantSpend[m] = (merchantSpend[m] || 0) + a
    } else income += a
  })

  const topCat = Object.entries(categorySpend).sort(([, a], [, b]) => b - a)[0]
  const topMerchant = Object.entries(merchantSpend).sort(([, a], [, b]) => b - a)[0]
  const savingsRate = income > 0 ? ((income - spent) / income * 100) : 0
  const surplus = income - spent

  if (/spend|expense|खर्च|where.*money|cost/.test(lower)) {
    const breakdown = Object.entries(categorySpend).sort(([,a],[,b])=>b-a).slice(0,5)
      .map(([n,a])=>`- **${n}**: ₹${(a as number).toFixed(0)}`).join('\n')
    return `Your total spending is **₹${spent.toFixed(0)}**.\n\nBreakdown:\n${breakdown}\n\nBiggest expense: **${topCat?.[0]}** at ₹${(topCat?.[1] as number)?.toFixed(0)}. ${Number(savingsRate.toFixed(1))<20?'⚠️ Consider cutting back to improve savings.':'✅ Good spending discipline!'}`
  }

  if (/sav|बचत|surplus/.test(lower)) {
    const sr = savingsRate.toFixed(1)
    return `Your savings rate is **${sr}%**.\n\n${Number(sr)>=20?`✅ Excellent! You're saving ₹${surplus.toFixed(0)} — above the 20% target.`:`📊 You're saving ₹${surplus.toFixed(0)}. To hit 20%, save ₹${((income*0.2)-surplus).toFixed(0)} more per month.`}\n\n**Tip:** Set up an automatic transfer on salary day to force savings before spending.`
  }

  if (/budget|plan|allocat/.test(lower)) {
    return `Based on your income of **₹${income.toFixed(0)}**, here's your 50/30/20 budget:\n\n- **Needs (50%)**: ₹${(income*0.5).toFixed(0)} — rent, groceries, utilities, transport\n- **Wants (30%)**: ₹${(income*0.3).toFixed(0)} — dining, entertainment, shopping\n- **Savings (20%)**: ₹${(income*0.2).toFixed(0)} — investments, emergency fund\n\nYou're currently spending **₹${spent.toFixed(0)}** which is **${(spent/income*100).toFixed(0)}%** of income.`
  }

  if (/invest|mutual fund|sip|stock/.test(lower)) {
    const investable = Math.max(0, surplus)
    return `With your monthly surplus of **₹${investable.toFixed(0)}**, here's a simple plan:\n\n- **50% → Index Fund SIP**: ₹${(investable*0.5).toFixed(0)} (Nifty 50 via Zerodha/Groww)\n- **30% → PPF/NPS**: ₹${(investable*0.3).toFixed(0)} (tax saving + long term)\n- **20% → Emergency fund**: ₹${(investable*0.2).toFixed(0)} (until you have 6 months expenses)\n\n**Start with**: A ₹${Math.round(investable*0.5/100)*100} SIP on Groww or Zerodha in a Nifty index fund.`
  }

  if (/merchant|who|most|frequent|shop/.test(lower)) {
    const top5 = Object.entries(merchantSpend).sort(([,a],[,b])=>b-a).slice(0,5)
      .map(([n,a])=>`- **${n}**: ₹${(a as number).toFixed(0)}`).join('\n')
    return `Your top spending merchants:\n\n${top5}\n\nYou spend the most at **${topMerchant?.[0]}** (₹${(topMerchant?.[1] as number)?.toFixed(0)}). ${(topMerchant?.[1] as number)>1000?'This is a significant expense — worth reviewing if it can be reduced.':''}`
  }

  if (/balance|account|total/.test(lower)) {
    return `Your account balance is **₹${totalBalance.toFixed(0)}**.\n\nIncome: **₹${income.toFixed(0)}** | Spent: **₹${spent.toFixed(0)}** | Net: **₹${surplus.toFixed(0)}**\n\n${transactions.length} transactions analyzed from your bank statement.`
  }

  if (/tip|advice|suggest|improve|help/.test(lower)) {
    return `Here are personalized tips based on your data:\n\n1. **Savings rate is ${savingsRate.toFixed(0)}%** — ${savingsRate>=20?'great, keep it up!':'aim for 20% by cutting '+topCat?.[0]}\n2. **Top spend: ${topCat?.[0]}** (₹${(topCat?.[1] as number)?.toFixed(0)}) — review if this can be reduced by 15%\n3. **Track daily** — just 60 seconds checking your budget keeps you on track\n4. **Automate savings** — set up ₹${Math.round(income*0.2/100)*100} auto-transfer on salary day`
  }

  return `Hi! I'm **Finn**, your AI financial advisor. I've analyzed **${transactions.length} transactions** from your bank statement.\n\nHere's a quick summary:\n- Income: **₹${income.toFixed(0)}**\n- Spent: **₹${spent.toFixed(0)}**\n- Savings rate: **${savingsRate.toFixed(1)}%**\n- Biggest expense: **${topCat?.[0] || 'N/A'}**\n\nAsk me about:\n- "Where am I spending the most?"\n- "What's my savings rate?"\n- "Give me a budget plan"\n- "Investment suggestions"\n- "Who do I spend on most?"`
}

export async function POST(req: NextRequest) {
  try {
    const { messages, financialData } = await req.json()
    const lastMsg = messages[messages.length - 1]?.content || ''
    const context = buildContext(financialData || {})

    // Try Gemini first
    if (process.env.GEMINI_API_KEY) {
      try {
        const systemMsg = `You are Finn, an expert AI financial advisor for Indian users embedded in Fintracker. You have access to real transaction data. Use INR (₹). Be concise (under 200 words). Use **bold** for key numbers. Give specific actionable advice.

Financial Data:
${context}`

        const geminiMessages = [
          { role: 'user', parts: [{ text: systemMsg }] },
          { role: 'model', parts: [{ text: 'I have your financial data ready. How can I help?' }] },
          ...messages.slice(-6).map((m: any) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          }))
        ]

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: geminiMessages,
              generationConfig: { maxOutputTokens: 500, temperature: 0.7 }
            })
          }
        )

        if (res.ok) {
          const d = await res.json()
          const reply = d.candidates?.[0]?.content?.parts?.[0]?.text
          if (reply) return NextResponse.json({ reply })
        }
      } catch (e) {
        console.error('Gemini error, using fallback:', e)
      }
    }

    // Smart fallback — always works
    const reply = smartFallback(lastMsg, financialData || {})
    return NextResponse.json({ reply })

  } catch (e) {
    console.error('AI route error:', e)
    return NextResponse.json({ reply: 'Sorry, something went wrong. Please try again.' }, { status: 500 })
  }
}
