import { NextRequest, NextResponse } from 'next/server'
import { getLoggedInUser } from '@/lib/actions/user.actions'
import { saveTransactions } from '@/lib/actions/transaction.actions'
export async function POST(req: NextRequest) {
  try {
    const user = await getLoggedInUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { transactions, statementMeta } = await req.json()
    const result = await saveTransactions(user.$id, transactions, statementMeta)
    return NextResponse.json(result)
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }) }
}
