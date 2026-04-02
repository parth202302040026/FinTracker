'use client'
import { useEffect } from "react"
export default function GlobalError({ error, reset }) {
  useEffect(() => { console.error('Global error:', error) }, [error])
  return (
    <html><body style={{background:'#080b18',display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',fontFamily:'Inter,sans-serif',margin:0}}>
      <div style={{textAlign:'center',padding:'2rem',maxWidth:'420px',background:'#141828',borderRadius:'24px',border:'1px solid #1e2440'}}>
        <div style={{fontSize:'3rem',marginBottom:'1rem'}}>⚠️</div>
        <h1 style={{color:'#fff',fontSize:'1.4rem',fontWeight:700,marginBottom:'0.5rem'}}>Something went wrong</h1>
        <p style={{color:'#94a3b8',fontSize:'0.875rem',marginBottom:'1.5rem'}}>Please try again.</p>
        <button onClick={reset} style={{background:'linear-gradient(135deg,#6366f1,#8b5cf6)',color:'#fff',border:'none',borderRadius:'12px',padding:'0.75rem 2rem',fontSize:'0.875rem',fontWeight:600,cursor:'pointer',marginRight:'0.75rem'}}>Try Again</button>
        <a href="/" style={{color:'#6366f1',textDecoration:'none',fontSize:'0.875rem',fontWeight:600}}>Go Home</a>
      </div>
    </body></html>
  )
}
