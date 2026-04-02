import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/appwrite'
import { getLoggedInUser } from '@/lib/actions/user.actions'

export async function POST(req: NextRequest) {
  try {
    const user = await getLoggedInUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id, category } = await req.json()
    if (!id || !category) return NextResponse.json({ error: 'Missing id or category' }, { status: 400 })

    const { database } = await createAdminClient()

    await database.updateDocument(
      process.env.APPWRITE_DATABASE_ID!,
      process.env.APPWRITE_TRANSACTION_COLLECTION_ID!,
      id,
      { category }
    )

    return NextResponse.json({ success: true })
  } catch (e: any) {
    console.error('Update category error:', e?.message)
    return NextResponse.json({ error: e?.message }, { status: 500 })
  }
}
