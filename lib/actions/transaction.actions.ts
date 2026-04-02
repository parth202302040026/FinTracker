'use server'
import { ID, Query } from 'node-appwrite'
import { createAdminClient } from '../appwrite'
import { parseStringify } from '../utils'

const { APPWRITE_DATABASE_ID: DB, APPWRITE_TRANSACTION_COLLECTION_ID: TXNS } = process.env

export const saveTransactions = async (userId: string, transactions: any[], statementMeta: any) => {
  try {
    const { database } = await createAdminClient()

    // Delete old transactions for this user
    try {
      const existing = await database.listDocuments(DB!, TXNS!, [
        Query.equal('userId', [userId]),
        Query.limit(500)
      ])
      await Promise.all(existing.documents.map(d =>
        database.deleteDocument(DB!, TXNS!, d.$id).catch(() => {})
      ))
    } catch {}

    // Save new ones — amount as number (double), email and channel get empty defaults
    let savedCount = 0
    for (const t of transactions.slice(0, 200)) {
      try {
        await database.createDocument(DB!, TXNS!, ID.unique(), {
          userId,
          name: (t.name || 'Transaction').slice(0, 100),
          amount: parseFloat(String(t.amount)) || 0,   // ← number not string
          email: '',                                    // ← required by table, send empty
          channel: t.paymentChannel || 'Online',        // ← maps to existing column
          category: t.category || 'Other',
          date: t.date || new Date().toISOString(),
          type: t.type || 'debit',
          paymentChannel: t.paymentChannel || 'Online',
          pending: false,
          bankName: (statementMeta?.bankName || 'Bank').slice(0, 100),
          accountNumber: (statementMeta?.accountNumber || '').slice(0, 50),
        })
        savedCount++
      } catch (e: any) {
        if (savedCount === 0) {
          console.error('First save error:', e?.message, JSON.stringify(e?.response))
        }
      }
    }

    console.log(`Saved ${savedCount}/${transactions.length} transactions`)
    return { saved: savedCount }
  } catch (e: any) {
    console.error('saveTransactions failed:', e?.message)
    return null
  }
}

export const getTransactions = async (userId: string) => {
  try {
    const { database } = await createAdminClient()

    if (!DB || !TXNS) return []

    const res = await database.listDocuments(DB, TXNS, [
      Query.equal('userId', [userId]),
      Query.orderDesc('date'),
      Query.limit(500),
    ])

    return parseStringify(res.documents.map((d: any) => ({
      id: d.$id,
      name: d.name,
      amount: parseFloat(String(d.amount)),
      date: d.date,
      type: d.type,
      category: d.category,
      paymentChannel: d.paymentChannel || d.channel,
      pending: d.pending,
      bankName: d.bankName,
      accountNumber: d.accountNumber,
    })))
  } catch (e: any) {
    console.error('getTransactions failed:', e?.message)
    return []
  }
}

export const deleteAllTransactions = async (userId: string) => {
  try {
    const { database } = await createAdminClient()
    const res = await database.listDocuments(DB!, TXNS!, [
      Query.equal('userId', [userId]),
      Query.limit(500)
    ])
    await Promise.all(res.documents.map(d =>
      database.deleteDocument(DB!, TXNS!, d.$id)
    ))
    return true
  } catch { return false }
}
