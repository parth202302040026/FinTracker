import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import TransactionsClient from '@/components/TransactionsClient'
export default async function TransactionsPage() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  return <TransactionsClient transactions={transactions} />
}
