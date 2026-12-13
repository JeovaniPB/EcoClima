import { NextResponse } from 'next/server';
import { n8nUrl, sendSummaryToN8n, summaryText } from '@/lib/n8n';
import { alertsLast24h, buildOverview } from '@/lib/overview';

export const dynamic = 'force-dynamic';

/** POST /api/alerts/summary — envía a Telegram (vía n8n) el resumen de 24 h de todas las salas. */
export async function POST() {
  const [{ rooms, settings }, alerts24h] = await Promise.all([buildOverview(), alertsLast24h()]);
  const r = await sendSummaryToN8n(rooms, alerts24h, settings);
  return NextResponse.json({ ok: r.status !== 'error', configured: !!n8nUrl(settings), status: r.status, http_status: r.httpStatus ?? null, detail: r.detail, preview: summaryText(rooms, settings, alerts24h) }, { status: r.status === 'error' ? 502 : 200 });
}
