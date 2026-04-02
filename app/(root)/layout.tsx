import { getLoggedInUser } from '@/lib/actions/user.actions'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import MobileTopBar from '@/components/MobileTopBar'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getLoggedInUser()
  if (!user) redirect('/sign-in')
  return (
    <div className="flex h-screen overflow-hidden" style={{background:'var(--bg-primary)'}}>
      <Sidebar user={user} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <MobileTopBar user={user} />
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  )
}
