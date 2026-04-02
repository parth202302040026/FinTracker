import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import { computeStats } from '@/lib/parser'
import AIAdvisorClient from '@/components/AIAdvisorClient'
export default async function AIAdvisorPage() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  const stats = computeStats(transactions)
  return <AIAdvisorClient user={user} transactions={transactions} stats={stats}
    totalBalance={stats.totalIncome - stats.totalSpent} />
}
