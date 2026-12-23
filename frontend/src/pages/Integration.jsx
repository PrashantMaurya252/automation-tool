import { ArrowLeft, Workflow } from 'lucide-react'
import React from 'react'
import { Link } from 'react-router-dom'

function Integration() {
  return (
    <div className='relative flex h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] px-4 py-12 text-white'>
      <div aria-hidden className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]'>
        <div className='relative z-10'>
          <header className='z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6'>
            <Link to={"/"} className='flex items-center gap-2.5'>
              <span className='grid size-8 place-items-center rounded-lg bg-white text-zinc-900'><Workflow size={17} /></span>
              <span className='text-sm font-medium tracking-tight'>Automate Tool</span>
            </Link>

            <Link to="/" className='flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-300 transition-300 hover:bg-white/10 hover:text-white'>
              <ArrowLeft size={14} /><span>Back to Chat</span></Link>
          </header>

          <div className='relative z-10 mx-auto max-w-3xl space-y-8'></div>
        </div>
      </div>
    </div>
  )
}

export default Integration