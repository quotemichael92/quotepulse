'use client';

import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

interface CheckoutButtonProps {
  quoteId?: string;
  clientEmail?: string;
  amount?: number;
  priceId?: string;
}

export default function CheckoutButton({
  quoteId,
  clientEmail,
  amount,
  priceId,
}: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleCheckout = async () => {
    if (loading) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId,
          clientEmail,
          amount,
          priceId,
          userId: user?.id,
        }),
      });

      const data = await res.json();
      if (res.ok && data.url) {
        window.location.assign(data.url);
      } else {
        console.error('Errore dal server:', data.error);
        setLoading(false);
      }
    } catch (error) {
      console.error('Errore durante il checkout:', error);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleCheckout}
      className="bg-primary hover:bg-primary/90 disabled:opacity-60 text-primary-foreground font-semibold px-6 py-3 rounded-lg shadow-md transition-all cursor-pointer"
    >
      {loading ? 'Reindirizzamento...' : 'Paga Ora'}
    </button>
  );
}