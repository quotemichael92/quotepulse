'use client';

import { Suspense, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

function QuoteSuccessContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const id = params?.id;
  const sessionId = searchParams.get('session_id');
  const targetUrl = id ? `/p/${id}?paid=1` : '/dashboard';

  useEffect(() => {
    if (!id) return;

    const timer = setTimeout(() => {
      router.replace(targetUrl);
    }, 1500);

    return () => clearTimeout(timer);
  }, [id, router, targetUrl]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl border border-slate-800 bg-slate-900 p-6 text-center space-y-4">
        <div className="inline-flex px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm font-semibold">
          Pagamento confermato
        </div>
        <h1 className="text-2xl font-bold">Acconto registrato</h1>
        <p className="text-sm text-slate-400">
          Ti stiamo riportando al preventivo aggiornato. Se non parte in automatico, clicca qui sotto.
        </p>
        {sessionId && (
          <p className="text-xs text-slate-500 break-all">
            Sessione: {sessionId}
          </p>
        )}
        <a
          href={targetUrl}
          className="inline-block w-full rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2.5 font-semibold text-white transition-colors"
        >
          Vai al preventivo
        </a>
      </div>
    </main>
  );
}

export default function QuotePaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <QuoteSuccessContent />
    </Suspense>
  );
}