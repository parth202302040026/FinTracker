import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import { computeStats } from '@/lib/parser'
import BudgetClient from '@/components/BudgetClient'
export default async function BudgetPage() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  const stats = computeStats(transactions)
  return <BudgetClient stats={stats} transactions={transactions} />
}
