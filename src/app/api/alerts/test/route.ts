import { NextResponse } from 'next/server';
import { getRooms, getSettings, insertAlert, listReadings, markNotified } from '@/lib/db';
import { n8nUrl, sendToN8n } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

/** POST /api/alerts/test — dispara una alerta de prueba real al webhook de n8n y devuelve su respuesta. */
export async function POST() {
  const [settings, rooms] = await Promise.all([getSettings(), getRooms()]);
  const room = rooms.find((r) => r.id === settings.sim_room) ?? rooms[0];
  const latest = (await listReadings(room.id, 1)).at(-1);
  const alert = await insertAlert({ ts: new Date().toISOString(), room_id: room.id, source: 'simulation', type: 'info', severity: 'info', message: 'Alerta de prueba disparada desde el panel. Si ves esto en Telegram, la cadena panel → n8n → bot funciona.' });
  const result = await sendToN8n(alert, room, latest, settings, true);
  await markNotified(alert.id, result.status, result.detail);
  return NextResponse.json({ ok: result.status !== 'error', configured: !!n8nUrl(settings), status: result.status, http_status: result.httpStatus ?? null, detail: result.detail, sent_payload: result.payload }, { status: result.status === 'error' ? 502 : 200 });
}
