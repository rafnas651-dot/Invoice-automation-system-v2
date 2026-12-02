import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Zap, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

export function Login() {
  const { login, demoLogin, isLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await login({ email, password })
      navigate('/dashboard')
    } catch {
      // toast shown in context
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = async () => {
    setSubmitting(true)
    try {
      await demoLogin()
      navigate('/dashboard')
    } catch {
      // toast shown in context
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-3">
          <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-500/30">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <span className="text-2xl font-black tracking-tight text-white">InvoiceAI</span>
        </div>
        <h2 className="mt-4 text-center text-xl font-bold tracking-tight text-slate-100">
          Financial Anomaly Detection Platform
        </h2>
        <p className="mt-1 text-center text-xs text-indigo-300">
          Automated OCR Extraction · Duplicate Identification · Fraud & Billing Error Verification
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-slate-900/90 backdrop-blur-xl py-8 px-6 shadow-2xl rounded-2xl border border-slate-800 sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Email Address
              </label>
              <div className="mt-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-700 rounded-xl placeholder-slate-500 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <div className="mt-1">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-700 rounded-xl placeholder-slate-500 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={submitting || isLoading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Authenticating...' : 'Sign In'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-slate-900 text-slate-400">Research & Thesis Evaluation Mode</span>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={submitting || isLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-indigo-500/30 rounded-xl shadow-sm text-sm font-semibold text-indigo-300 bg-indigo-950/50 hover:bg-indigo-900/60 transition-colors"
              >
                <Sparkles size={16} className="text-indigo-400" />
                Instant Demo Access (demo@example.com)
              </button>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300">
              Create one now
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-400">
          <div className="p-2 rounded-lg bg-slate-900/50 border border-slate-800/80">
            <CheckCircle2 size={14} className="mx-auto mb-1 text-emerald-400" />
            <span>OCR Extraction</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/50 border border-slate-800/80">
            <ShieldAlert size={14} className="mx-auto mb-1 text-amber-400" />
            <span>Fraud & Anomaly</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/50 border border-slate-800/80">
            <Sparkles size={14} className="mx-auto mb-1 text-indigo-400" />
            <span>Thesis Benchmark</span>
          </div>
        </div>
      </div>
    </div>
  )
}
export default Login
