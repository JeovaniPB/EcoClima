import { NextRequest, NextResponse } from 'next/server';
import { getRooms, getSettings, listReadings, summarize } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/telemetry?room=aula-a1&hours=6 → lectura más reciente, serie y resumen de ahorro/desperdicio. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const settings = await getSettings();
  const rooms = await getRooms();
  const wanted = q.get('room') || settings.sim_room;
  const room = rooms.find((r) => r.id === wanted)?.id ?? rooms[0]?.id ?? wanted;
  const hours = Math.min(Math.max(Number(q.get('hours')) || 6, 1), 72);
  const [series, summary] = await Promise.all([listReadings(room, hours), summarize(room, 24, settings)]);
  return NextResponse.json({ room, rooms, latest: series.at(-1) ?? null, series, summary });
}
