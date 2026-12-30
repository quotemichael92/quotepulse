import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const quoteId = searchParams.get('id');
    const userId = searchParams.get('user_id');
    const userEmail = searchParams.get('email')?.trim();

    if (quoteId) {
      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('id', quoteId)
        .single();

      if (error) throw error;
      return NextResponse.json({ success: true, quote: data });
    }

    let query = supabase
      .from('quotes')
      .select('*')
      .order('created_at', { ascending: false });

    if (userId && userEmail) {
      query = query.or(`user_id.eq.${userId},professional_email.ilike.${userEmail}`);
    } else if (userId) {
      query = query.eq('user_id', userId);
    } else if (userEmail) {
      query = query.ilike('professional_email', userEmail);
    }

    const { data, error } = await query;

    if (error) throw error;
    return NextResponse.json({ success: true, quotes: data });

  } catch (err: any) {
    console.error('Errore API quotes GET:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}