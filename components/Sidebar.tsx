'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { logoutAccount } from '@/lib/actions/user.actions'

const NAV = [
  { href:'/dashboard',   icon:'⬡',  label:'Dashboard'    },
  { href:'/upload',      icon:'⬆',  label:'Upload Statement' },
  { href:'/transactions',icon:'≡',  label:'Transactions' },
  { href:'/analytics',   icon:'◈',  label:'Analytics'    },
  { href:'/budget',      icon:'◎',  label:'Budget'       },
  { href:'/ai-advisor',  icon:'✦',  label:'AI Advisor'   },
  { href:'/settings',    icon:'◇',  label:'Settings'     },
]

export default function Sidebar({ user }: { user: any }) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await logoutAccount()
    router.push('/sign-in')
  }

  return (
    <aside className="sidebar no-scrollbar">
      {/* Logo */}
      <div>
        <Link href="/dashboard" className="flex items-center gap-3 mb-8 px-1">
          <div className="size-9 rounded-xl flex items-center justify-center text-white font-black text-lg shrink-0"
            style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)',boxShadow:'0 4px 15px rgba(99,102,241,0.4)'}}>F</div>
          <span className="text-lg font-black text-white hidden xl:block tracking-tight">Fintracker</span>
        </Link>

        {/* Nav */}
        <nav className="flex flex-col gap-1">
          {NAV.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href+'/') && item.href !== '/'
            return (
              <Link key={item.href} href={item.href}
                className={`sidebar-link ${active?'active':''}`}>
                <span className="text-lg w-6 text-center shrink-0">{item.icon}</span>
                <span className="hidden xl:block">{item.label}</span>
                {active && <span className="ml-auto hidden xl:block size-1.5 rounded-full" style={{background:'#6366f1'}} />}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* User */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{background:'var(--bg-card)',border:'1px solid var(--border)'}}>
          <div className="size-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 text-white"
            style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>
            {user?.firstName?.[0]?.toUpperCase()||'U'}
          </div>
          <div className="flex-1 min-w-0 hidden xl:block">
            <p className="text-sm font-semibold text-white truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs truncate" style={{color:'var(--text-muted)'}}>{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="flex items-center gap-3 p-3 rounded-xl w-full transition-all hover:bg-red-500/10 group"
          style={{color:'var(--text-muted)'}}>
          <span className="text-lg w-6 text-center shrink-0 group-hover:scale-110 transition-transform">⏻</span>
          <span className="hidden xl:block text-sm font-medium group-hover:text-red-400 transition-colors">Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
