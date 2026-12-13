import { NextRequest, NextResponse } from 'next/server';
import { ingestAuthorized } from '@/lib/auth';
import { getRooms } from '@/lib/db';
import { normalize, processReading, withOutdoor } from '@/lib/ingest';

export const dynamic = 'force-dynamic';

/**
 * POST /api/telemetry/ingest — endpoint agnóstico del origen.
 * Acepta el JSON normalizado (source: "simulation" | "ttn") o un uplink crudo de TTN v3 (webhook).
 * Si INGEST_API_KEY está definida se exige `x-api-key` o `Authorization: Bearer <key>`.
 */
export async function POST(req: NextRequest) {
  if (!ingestAuthorized(req)) return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'JSON inválido' }, { status: 400 }); }
  const payload = normalize(body);
  if (typeof payload === 'string') return NextResponse.json({ ok: false, error: payload }, { status: 422 });
  const rooms = await getRooms();
  if (!rooms.some((r) => r.id === payload.room_id)) return NextResponse.json({ ok: false, error: `El aula "${payload.room_id}" no existe. Aulas: ${rooms.map((r) => r.id).join(', ')}` }, { status: 404 });
  const { reading, alerts } = await processReading(withOutdoor(payload));
  return NextResponse.json({ ok: true, reading_id: reading.id, alerts: alerts.map((a) => ({ id: a.id, type: a.type, severity: a.severity, notify_status: a.notify_status })) });
}
