import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import SettingsClient from '@/components/SettingsClient'
export default async function SettingsPage() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  return <SettingsClient user={user} txnCount={transactions.length} />
}
