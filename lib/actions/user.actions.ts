'use server'
import { ID, Query } from 'node-appwrite'
import { createAdminClient, createSessionClient } from '../appwrite'
import { cookies } from 'next/headers'
import { parseStringify } from '../utils'

const { APPWRITE_DATABASE_ID: DB, APPWRITE_USER_COLLECTION_ID: USERS } = process.env

export const getUserInfo = async ({ userId }: { userId: string }) => {
  try {
    const { database } = await createAdminClient()
    const user = await database.listDocuments(DB!, USERS!, [Query.equal('userId', [userId])])
    return parseStringify(user.documents[0])
  } catch (e) { console.error('getUserInfo error:', e); return null }
}

export const signIn = async ({ email, password }: { email: string; password: string }) => {
  try {
    const { account } = await createAdminClient()
    const session = await account.createEmailPasswordSession(email, password)
    cookies().set('appwrite-session', session.secret, {
      path: '/', httpOnly: true, sameSite: 'strict', secure: true
    })
    return parseStringify(await getUserInfo({ userId: session.userId }))
  } catch (e: any) {
    console.error('signIn error:', e?.message, e?.response)
    return null
  }
}

export const signUp = async ({ email, password, firstName, lastName }: {
  email: string; password: string; firstName: string; lastName: string
}) => {
  console.log('signUp called with:', { email, firstName, lastName })
  console.log('DB:', DB, 'USERS:', USERS)
  console.log('PROJECT:', process.env.NEXT_PUBLIC_APPWRITE_PROJECT)
  console.log('ENDPOINT:', process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  console.log('HAS KEY:', !!process.env.NEXT_APPWRITE_KEY)

  try {
    const { account, database } = await createAdminClient()

    // Step 1: Create auth account
    console.log('Creating account...')
    let newAccount
    try {
      newAccount = await account.create(ID.unique(), email, password, `${firstName} ${lastName}`)
      console.log('Account created:', newAccount.$id)
    } catch (e: any) {
      console.error('account.create FAILED:', e?.message, JSON.stringify(e?.response))
      throw e
    }

    // Step 2: Create user document
    console.log('Creating user document...')
    try {
      const newUser = await database.createDocument(DB!, USERS!, ID.unique(), {
        userId: newAccount.$id,
        email,
        firstName,
        lastName,
        dwollaCustomerId: '',
        dwollaCustomerUrl: '',
        address1: '',
        city: '',
        state: '',
        postalCode: '',
        dateOfBirth: '',
        ssn: '',
      })
      console.log('User document created:', newUser.$id)

      // Step 3: Create session
      const session = await account.createEmailPasswordSession(email, password)
      cookies().set('appwrite-session', session.secret, {
        path: '/', httpOnly: true, sameSite: 'strict', secure: true
      })

      return parseStringify(newUser)
    } catch (e: any) {
      console.error('database.createDocument FAILED:', e?.message, JSON.stringify(e?.response))
      // Clean up - delete the auth account if DB write failed
      try { await account.delete() } catch {}
      throw e
    }
  } catch (e: any) {
    console.error('signUp top-level error:', e?.message)
    return null
  }
}

export const getLoggedInUser = async () => {
  try {
    const { account } = await createSessionClient()
    const result = await account.get()
    return parseStringify(await getUserInfo({ userId: result.$id }))
  } catch { return null }
}

export const logoutAccount = async () => {
  try {
    const { account } = await createSessionClient()
    cookies().delete('appwrite-session')
    await account.deleteSession('current')
    return true
  } catch { return null }
}
