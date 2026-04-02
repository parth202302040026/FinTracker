import { NextRequest, NextResponse } from 'next/server'
import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
export async function GET(req: NextRequest) {
  try {
    const user = await getLoggedInUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const txns = await getTransactions(user.$id)
    return NextResponse.json({ transactions: txns || [] })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }) }
}
