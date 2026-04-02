export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="flex min-h-screen w-full justify-between font-inter bg-[#0d0f1e]">
      {children}
      <div className="auth-asset relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#6c63ff]/20 to-[#a78bfa]/10" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[400px] rounded-full bg-[#6c63ff]/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 size-[300px] rounded-full bg-[#a78bfa]/10 blur-3xl" />
        
        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full gap-8 px-12">
          <div className="flex-center size-20 rounded-3xl bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] shadow-2xl shadow-[#6c63ff]/30">
            <span className="text-white font-bold text-4xl">F</span>
          </div>
          <div className="text-center">
            <h2 className="text-4xl font-bold text-white mb-3">Fintracker</h2>
            <p className="text-gray-400 text-lg max-w-xs leading-relaxed">
              Your smart personal finance manager. Track, analyze, and grow your wealth.
            </p>
          </div>
          
          {/* Feature pills */}
          <div className="flex flex-col gap-3 w-full max-w-[280px]">
            {[
              { icon: '📊', label: 'AI-powered insights' },
              { icon: '🔗', label: 'Link all your banks' },
              { icon: '💸', label: 'Smart spend tracking' },
              { icon: '🔒', label: 'Bank-level security' },
            ].map(f => (
              <div key={f.label} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                <span className="text-xl">{f.icon}</span>
                <span className="text-gray-300 font-medium text-sm">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
