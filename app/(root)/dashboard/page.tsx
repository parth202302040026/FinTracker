import { getLoggedInUser } from '@/lib/actions/user.actions'
import { getTransactions } from '@/lib/actions/transaction.actions'
import { computeStats, CATEGORY_META } from '@/lib/parser'
import DashboardClient from '@/components/DashboardClient'

export default async function Dashboard() {
  const user = await getLoggedInUser()
  const transactions = await getTransactions(user.$id) || []
  const stats = computeStats(transactions)
  return <DashboardClient user={user} transactions={transactions} stats={stats} />
}
