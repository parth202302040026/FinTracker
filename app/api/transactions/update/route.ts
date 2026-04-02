import { NextRequest, NextResponse } from 'next/server'
import { getLoggedInUser } from '@/lib/actions/user.actions'
import { createAdminClient } from '@/lib/appwrite'

export async function POST(req: NextRequest) {
  try {
    const user = await getLoggedInUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { id, category } = await req.json()
    const { database } = await createAdminClient()
    await database.updateDocument(
      process.env.APPWRITE_DATABASE_ID!,
      process.env.APPWRITE_TRANSACTION_COLLECTION_ID!,
      id,
      { category }
    )
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
