'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { logoutAccount } from '@/lib/actions/user.actions'
const NAV = [
  {href:'/dashboard',icon:'⬡',label:'Dashboard'},
  {href:'/upload',icon:'⬆',label:'Upload'},
  {href:'/transactions',icon:'≡',label:'Transactions'},
  {href:'/analytics',icon:'◈',label:'Analytics'},
  {href:'/budget',icon:'◎',label:'Budget'},
  {href:'/ai-advisor',icon:'✦',label:'AI Advisor'},
  {href:'/settings',icon:'◇',label:'Settings'},
]
export default function MobileTopBar({ user }: { user: any }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  return (
    <>
      <div className="mobile-nav">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl flex items-center justify-center text-white font-black" style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)'}}>F</div>
          <span className="font-bold text-white">Fintracker</span>
        </div>
        <button onClick={()=>setOpen(true)} className="text-white text-xl p-1">☰</button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex" onClick={()=>setOpen(false)}>
          <div className="w-64 h-full flex flex-col p-6 gap-2" style={{background:'var(--bg-secondary)',borderRight:'1px solid var(--border)'}} onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-white">Menu</span>
              <button onClick={()=>setOpen(false)} className="text-gray-400">✕</button>
            </div>
            {NAV.map(item=>(
              <Link key={item.href} href={item.href} onClick={()=>setOpen(false)}
                className={`sidebar-link ${pathname===item.href?'active':''}`}>
                <span>{item.icon}</span><span>{item.label}</span>
              </Link>
            ))}
            <button onClick={async()=>{await logoutAccount();router.push('/sign-in')}}
              className="sidebar-link mt-4 text-red-400">
              <span>⏻</span><span>Sign Out</span>
            </button>
          </div>
          <div className="flex-1 bg-black/50 backdrop-blur-sm" />
        </div>
      )}
    </>
  )
}
