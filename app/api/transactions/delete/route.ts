import { NextRequest, NextResponse } from 'next/server'
import { getLoggedInUser } from '@/lib/actions/user.actions'
import { deleteAllTransactions } from '@/lib/actions/transaction.actions'
export async function POST(req: NextRequest) {
  try {
    const user = await getLoggedInUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await deleteAllTransactions(user.$id)
    return NextResponse.json({ success: true })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }) }
}
