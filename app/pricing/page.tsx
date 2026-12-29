'use client'

import { useState } from 'react'
import { createClient } from '@/app/utils/supabase/client'

export default function PricingPage() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubscribe = async (priceId: string, planName: string) => {
    setLoadingPlan(planName)
    setErrorMessage(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        window.location.href = '/login'
        return
      }

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId,
          userId: user.id,
          clientEmail: user.email,
        }),
      })

      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        setErrorMessage(data.error || 'Errore durante la creazione della sessione di abbonamento.')
      }
    } catch (err) {
      console.error(err)
      setErrorMessage('Errore di connessione.')
    } finally {
      setLoadingPlan(null)
    }
  }

  return (
    <main className="min-h-screen bg-[#05070b] text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Scegli il tuo piano QuotePulse
          </h1>
          <p className="text-sm text-gray-400">
            Attiva un abbonamento per accedere alla dashboard e creare preventivi interattivi.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/50 text-red-200 text-sm text-center">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Piano Base 29€ */}
          <div className="p-6 bg-[#131f37] border border-[#23385d] rounded-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Piano Starter</h2>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-800 text-slate-300 rounded-full">
                  Base
                </span>
              </div>
              <p className="text-3xl font-extrabold text-blue-400 mt-3">
                €29 <span className="text-sm font-normal text-slate-400">/mese</span>
              </p>
              <p className="text-xs text-slate-300 mt-2">
                Ideale per professionisti che vogliono digitalizzare i propri preventivi.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li>✓ <strong>Preventivi interattivi:</strong> Invia preventivi moderni che i clienti aprono online.</li>
                <li>✓ <strong>Firma digitale Canvas:</strong> Il cliente firma direttamente dallo schermo.</li>
                <li>✓ <strong>Tracciamento aperture:</strong> Vedi quando il cliente visualizza il preventivo.</li>
                <li className="text-slate-500">✕ Note audio/video e pitch personalizzati</li>
              </ul>
            </div>
            <button
              onClick={() => handleSubscribe('price_1TyBxsGc2QPdKxT7HMWzVJHs', 'base')}
              disabled={loadingPlan !== null}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition disabled:opacity-50 cursor-pointer"
            >
              {loadingPlan === 'base' ? 'Reindirizzamento...' : 'Attiva Piano Base'}
            </button>
          </div>

          {/* Piano Pro 59€ */}
          <div className="p-6 bg-gradient-to-r from-purple-900/40 to-indigo-900/40 border border-purple-500/40 rounded-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Piano Pro 🚀</h2>
                <span className="text-xs font-semibold px-2.5 py-1 bg-purple-950 text-purple-300 border border-purple-800 rounded-full">
                  Consigliato
                </span>
              </div>
              <p className="text-3xl font-extrabold text-purple-400 mt-3">
                €59 <span className="text-sm font-normal text-slate-300">/mese</span>
              </p>
              <p className="text-xs text-slate-200 mt-2">
                Per chi vuole un motore di vendita e trattativa imbattibile.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-200">
                <li>✓ <strong>Trattative illimitate:</strong> Nessun limite sui preventivi o spazi aperti.</li>
                <li>✓ <strong>Firma + Audio/Video pitch:</strong> Aggiungi messaggi vocali o video di valore.</li>
                <li>✓ <strong>Protezione Scope Shield:</strong> Strumenti per bloccare richieste extra non pagate.</li>
                <li>✓ <strong>Zero branding (White-Label):</strong> Via il logo della piattaforma, solo la tua immagine.</li>
              </ul>
            </div>
            <button
              onClick={() => handleSubscribe('price_1TyC2LGc2QPdKxT7CPKm6oPB', 'pro')}
              disabled={loadingPlan !== null}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-sm font-bold rounded-lg transition disabled:opacity-50 cursor-pointer"
            >
              {loadingPlan === 'pro' ? 'Reindirizzamento...' : 'Abbonati a Pro'}
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}