import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import { computeStats } from '@/lib/parser'
import AnalyticsClient from '@/components/AnalyticsClient'
export default async function Analytics() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  const stats = computeStats(transactions)
  return <AnalyticsClient transactions={transactions} stats={stats} />
}
