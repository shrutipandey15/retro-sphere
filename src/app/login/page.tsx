'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { 
  Lock, 
  Github, 
  ArrowLeft, 
  CheckCircle, 
  Mail 
} from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Check your email for the magic link!')
    }
    setIsLoading(false)
  }

  const handleOAuthLogin = async (provider: 'github' | 'google') => {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    })
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-purple-500/20 rounded-full blur-[128px]" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-emerald-500/20 rounded-full blur-[128px]" />

      <div className="relative z-10 w-full max-w-md p-8 bg-white/[0.03] border border-white/10 rounded-3xl backdrop-blur-xl">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-purple-500/10 rounded-full ring-1 ring-purple-500/30">
              <Lock className="text-purple-400" size={32} />
            </div>
          </div>
          <h1 className="text-2xl font-bold mb-2">Retro Login</h1>
          <p className="text-white/40 text-sm">Save your history & custom templates</p>
        </div>

        <div className="space-y-3 mb-6">
          <button
            onClick={() => handleOAuthLogin('github')}
            className="w-full py-3 bg-white text-black font-semibold rounded-xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
          >
            <Github size={20} />
            Continue with GitHub
          </button>
        </div>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
          <div className="relative flex justify-center text-sm"><span className="px-2 bg-[#1a1a1a] text-white/40">Or use email</span></div>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 text-white/20" size={18} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-purple-500/50 transition-colors"
              required
            />
          </div>
          <button
            disabled={isLoading}
            className="w-full py-3 bg-white/10 text-white font-medium rounded-xl hover:bg-white/20 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Sending Link...' : 'Send Magic Link'}
          </button>
        </form>

        {message && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-lg text-center flex items-center justify-center gap-2">
            <CheckCircle size={16} />
            {message}
          </div>
        )}
        
        <div className="mt-6 text-center">
          <button onClick={() => router.push('/')} className="text-sm text-white/40 hover:text-white transition-colors flex items-center justify-center gap-2 mx-auto">
            <ArrowLeft size={14} /> Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}