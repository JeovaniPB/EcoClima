import { NextRequest, NextResponse } from 'next/server';
import { listAlerts } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/events?filter=all|alerts|simulation|ttn&limit=100 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const events = await listAlerts(q.get('filter') ?? 'all', Math.min(Number(q.get('limit')) || 100, 500));
  return NextResponse.json({ events });
}
