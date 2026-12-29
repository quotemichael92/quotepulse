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
          },
        })
        if (error) {
          setErrorMessage(
            error.message.toLowerCase().includes('already registered')
              ? 'Questa email è già registrata. Prova ad accedere.'
              : 'Impossibile completare la registrazione. Controlla i dati e riprova.'
          )
        } else {
          setSuccessMessage(
            "Registrazione completata! Controlla la tua email per confermare l'account."
          )
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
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
            setErrorMessage('Errore nel verificare il tuo abbonamento. Riprova tra poco.')
            return
          }

          const hasActiveSub =
            Array.isArray(subscriptions) &&
            subscriptions.some(
              (sub) => sub.status === 'active' || sub.status === 'trialing'
            )

          window.location.href = hasActiveSub ? '/dashboard' : '/pricing'
        }
      }
    } catch {
      setErrorMessage("Errore imprevisto durante l'accesso. Riprova tra poco.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 border p-6 rounded-xl shadow-sm bg-white">
        <h1 className="text-xl font-bold text-center">
          {isSignUp ? 'Crea un account' : 'Accedi a Quotepulse'}
        </h1>
        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg p-2.5 text-sm"
              placeholder="tua@email.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-lg p-2.5 text-sm"
            />
          </div>

          {errorMessage && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? 'Elaborazione...' : isSignUp ? 'Registrati' : 'Accedi'}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setErrorMessage(null)
            setSuccessMessage(null)
          }}
          className="w-full text-xs text-center text-gray-500 hover:underline"
        >
          {isSignUp ? 'Hai già un account? Accedi' : 'Non hai un account? Registrati'}
        </button>
      </div>
    </div>
  )
}