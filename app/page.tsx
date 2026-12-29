'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          }
        })

        if (error) {
          setErrorMessage(
            error.message.toLowerCase().includes('already registered')
              ? 'Questa email è già registrata. Prova ad accedere.'
              : 'Impossibile completare la registrazione. Controlla i dati e riprova.'
          )
        } else {
          setSuccessMessage(
            "Registrazione completata con successo! Controlla la tua email per confermare l'account."
          )
          setIsSignUp(false)
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          setErrorMessage(
            error.message.toLowerCase().includes('invalid login credentials')
              ? 'Email o password non validi. Se non hai ancora un account, clicca su Registrati.'
              : 'Accesso non riuscito. Riprova tra qualche istante.'
          )
        } else if (data?.user) {
          const { data: subscriptions, error: subError } = await supabase
            .from('subscriptions')
            .select('status, created_at')
            .eq('user_id', data.user.id)
            .order('created_at', { ascending: false, nullsFirst: false })
            .limit(10)

          if (subError) {
            console.error('Errore nel recupero della sottoscrizione:', subError)
            setErrorMessage('Errore nel verificare il tuo abbonamento. Riprova tra poco.')
            return
          }

          const hasActiveSub =
            Array.isArray(subscriptions) &&
            subscriptions.some(
              (sub) => sub.status === 'active' || sub.status === 'trialing'
            )

          if (hasActiveSub) {
            window.location.href = '/dashboard'
          } else {
            window.location.href = '/pricing'
          }
        }
      }
    } catch (err: any) {
      console.error('Errore imprevisto durante l’autenticazione:', err)
      setErrorMessage('Si è verificato un errore imprevisto durante l’accesso.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#07090e] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">

      {/* Sfumature decorative di sfondo in stile QuotePulse */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-purple-600/15 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-blue-600/10 blur-[150px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md bg-[#111827]/80 backdrop-blur-xl border border-gray-800 rounded-3xl p-8 shadow-2xl relative z-10 my-8">

        <div className="text-center space-y-2 mb-6">
          <div className="flex justify-center items-center gap-2 mb-2">
            <span className="w-3 h-3 rounded-full bg-purple-500 animate-pulse"></span>
            <span className="font-extrabold tracking-tight text-lg bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              QuotePulse
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white">
            {isSignUp ? 'Crea un account' : 'Accedi a QuotePulse'}
          </h1>
          <p className="text-gray-400 text-sm">
            {isSignUp ? 'Inserisci le tue credenziali per registrarti' : 'Inserisci le tue credenziali per continuare'}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#07090e] border border-gray-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              placeholder="tua@email.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#07090e] border border-gray-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              placeholder="••••••••"
            />
          </div>

          {errorMessage && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/40 p-3 text-xs text-red-200">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-purple-600/35 transition duration-200 text-sm disabled:opacity-50 cursor-pointer mt-2"
          >
            {loading ? 'Elaborazione in corso...' : isSignUp ? 'Registrati' : 'Accedi'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp)
              setErrorMessage(null)
              setSuccessMessage(null)
            }}
            className="text-xs text-gray-400 hover:text-purple-400 transition cursor-pointer"
          >
            {isSignUp ? 'Hai già un account? Accedi' : 'Non hai un account? Registrati'}
          </button>
        </div>

      </div>

    </main>
  )
}