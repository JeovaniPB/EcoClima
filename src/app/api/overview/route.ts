import { NextResponse } from 'next/server';
import { currentOutdoor } from '@/lib/outdoor';
import { alertsLast24h, buildOverview } from '@/lib/overview';

export const dynamic = 'force-dynamic';

/** GET /api/overview → estado de todas las salas (última lectura, score, ahorro/desperdicio, mapa de calor 24 h). */
export async function GET() {
  const [{ rooms }, alerts24h] = await Promise.all([buildOverview(), alertsLast24h()]);
  return NextResponse.json({ rooms, alerts24h, outdoor: currentOutdoor() });
}
