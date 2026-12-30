import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatClientName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Cliente';
  if (trimmed === trimmed.toLowerCase() || trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return trimmed;
}

function formatProjectTitle(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Sviluppo piattaforma web.';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function cleanOptionLabel(raw: string): string {
  return raw
    .replace(/\s*\(\s*[+-]?\s*€\s*\d+(?:[.,]\d+)?\s*\)/gi, '')
    .replace(/\s*[-–]\s*[+-]?\s*€\s*\d+(?:[.,]\d+)?\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatEur(amount: number): string {
  const formatted = amount.toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `€\u00A0${formatted}`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { data: quote, error } = await supabase
    .from('quotes')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !quote) {
    return new NextResponse('Preventivo non trovato', { status: 404 });
  }

  // Correzione priorità: cerchiamo prima base_price, poi total, evitando vecchi amount errati
  const basePrice = Number(
    quote.base_price ??
      quote.basePrice ??
      quote.price ??
      quote.total ??
      quote.amount ??
      0
  );

  const projectDesc =
    quote.project_description ||
    quote.projectDescription ||
    quote.description ||
    quote.projectName ||
    'Sviluppo piattaforma web';

  const items: { description: string; price: number }[] = [
    { description: formatProjectTitle(projectDesc), price: basePrice },
  ];

  if (Array.isArray(quote.options)) {
    quote.options.forEach((opt: any) => {
      if (typeof opt === 'string') {
        const lowerOpt = opt.toLowerCase();
        const isZeroPrice =
          lowerOpt.includes('acconto') ||
          lowerOpt.includes('nota') ||
          lowerOpt.includes('vocale');
        const matchPrice = opt.match(/€\s*(\d+(?:[.,]\d+)?)/);
        const parsedPrice = matchPrice
          ? Number(matchPrice[1].replace(',', '.'))
          : 0;
        const cleanedDesc = cleanOptionLabel(opt) || opt;

        items.push({
          description: cleanedDesc,
          price: isZeroPrice ? 0 : parsedPrice,
        });
      } else if (opt) {
        const rawTitle = String(opt.title || opt.name || 'Opzione aggiuntiva');
        const titleStr = rawTitle.toLowerCase();
        const isZeroPrice =
          titleStr.includes('acconto') ||
          titleStr.includes('nota') ||
          titleStr.includes('vocale');

        const rawPrice = opt.price ?? opt.cost ?? opt.amount ?? opt.value;
        let extractedPrice = Number(rawPrice);

        if (isNaN(extractedPrice) || rawPrice === undefined || rawPrice === null) {
          const matchPrice = rawTitle.match(/€\s*(\d+(?:[.,]\d+)?)/);
          extractedPrice = matchPrice
            ? Number(matchPrice[1].replace(',', '.'))
            : 0;
        }

        items.push({
          description: cleanOptionLabel(rawTitle) || rawTitle,
          price: isZeroPrice ? 0 : extractedPrice,
        });
      }
    });
  }

  const calculatedTotal = items.reduce((sum, item) => sum + item.price, 0);

  const quoteData = {
    id: quote.id,
    clientName: formatClientName(
      quote.client_name || quote.clientName || 'Cliente'
    ),
    projectName: formatProjectTitle(projectDesc),
    date: new Date(quote.created_at || Date.now()).toLocaleDateString('it-IT'),
    items,
    totalAmount: formatEur(calculatedTotal),
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="it">
    <head>
      <meta charset="UTF-8">
      <title>Proposta Commerciale #${escapeHtml(quoteData.id.slice(0, 8))}</title>
      <style>
        :root {
          --primary: #0f172a;
          --accent: #2563eb;
          --slate-light: #f8fafc;
          --border: #e2e8f0;
          --text: #334155;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          padding: 50px;
          color: var(--text);
          max-width: 800px;
          margin: 0 auto;
          background-color: #ffffff;
          line-height: 1.5;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid var(--primary);
          padding-bottom: 24px;
          margin-bottom: 30px;
        }
        .brand {
          font-size: 20px;
          font-weight: 800;
          color: var(--primary);
          letter-spacing: -0.5px;
        }
        .brand span {
          color: var(--accent);
        }
        .doc-info {
          text-align: right;
          font-size: 13px;
          color: #64748b;
        }
        .doc-info strong {
          color: var(--primary);
        }
        .client-card {
          background-color: var(--slate-light);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 30px;
        }
        .client-card h3 {
          margin: 0 0 8px 0;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #64748b;
        }
        .client-card p {
          margin: 4px 0;
          font-size: 15px;
          color: var(--primary);
          font-weight: 500;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
          table-layout: fixed;
        }
        th, td {
          padding: 14px 16px;
          text-align: left;
          border-bottom: 1px solid var(--border);
          font-size: 14px;
          vertical-align: top;
        }
        th.col-price, td.col-price {
          width: 150px;
          text-align: right;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        th {
          background-color: var(--slate-light);
          color: var(--primary);
          font-weight: 600;
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 0.8px;
        }
        tbody tr:nth-child(even) {
          background-color: #fafbfd;
        }
        .total-box {
          display: flex;
          justify-content: flex-end;
          margin-top: 20px;
        }
        .total-card {
          background: var(--primary);
          color: white;
          padding: 16px 24px;
          border-radius: 8px;
          text-align: right;
          min-width: 240px;
        }
        .total-card .label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #94a3b8;
          margin-bottom: 4px;
        }
        .total-card .amount {
          font-size: 22px;
          font-weight: 800;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .footer-note {
          margin-top: 60px;
          font-size: 12px;
          color: #94a3b8;
          text-align: center;
          border-top: 1px solid var(--border);
          padding-top: 20px;
        }
        .no-print {
          margin-top: 40px;
          text-align: center;
        }
        .print-btn {
          padding: 12px 24px;
          background: var(--accent);
          color: #fff;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
          transition: background 0.2s;
        }
        .print-btn:hover {
          background: #1d4ed8;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
          .total-card { background: #0f172a !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          th { background-color: #f1f5f9 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .client-card { background-color: #f8fafc !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">
          Quote<span>Pulse</span>
        </div>
        <div class="doc-info">
          <div>Proposta ID: <strong>#${escapeHtml(quoteData.id.slice(0, 8))}</strong></div>
          <div>Data emissione: <strong>${escapeHtml(quoteData.date)}</strong></div>
        </div>
      </div>

      <div class="client-card">
        <h3>Committente</h3>
        <p>${escapeHtml(quoteData.clientName)}</p>
        <p style="font-size: 13px; color: #64748b; font-weight: normal; margin-top: 6px;">Oggetto: ${escapeHtml(quoteData.projectName)}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Descrizione Servizi &amp; Moduli</th>
            <th class="col-price">Importo</th>
          </tr>
        </thead>
        <tbody>
          ${quoteData.items
            .map(
              (item) => `
            <tr>
              <td>${escapeHtml(item.description)}</td>
              <td class="col-price" style="font-weight: 500;">${escapeHtml(formatEur(item.price))}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="total-box">
        <div class="total-card">
          <div class="label">Totale Proposta</div>
          <div class="amount">${escapeHtml(quoteData.totalAmount)}</div>
        </div>
      </div>

      <div class="footer-note">
        Documento generato digitalmente tramite piattaforma QuotePulse • Validità 30 giorni dalla data di emissione.
      </div>

      <div class="no-print">
        <button onclick="window.print()" class="print-btn">🖨️ Stampa o Salva PDF</button>
      </div>

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  return new NextResponse(htmlContent, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}