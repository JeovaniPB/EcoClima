import { NextRequest, NextResponse } from 'next/server';
import { ingestAuthorized } from '@/lib/auth';
import { currentOutdoor, saveRealOutdoor } from '@/lib/outdoor';

export const dynamic = 'force-dynamic';

/** GET /api/outdoor → lectura vigente de la estación exterior global. */
export async function GET() {
  return NextResponse.json({ outdoor: currentOutdoor() });
}

/**
 * POST /api/outdoor — uplink del sensor exterior (único y compartido por todas las aulas).
 * Acepta { temp, humidity?, device_id? } (también temp_out / temperature) o un uplink crudo de TTN v3.
 */
export async function POST(req: NextRequest) {
  if (!ingestAuthorized(req)) return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ ok: false, error: 'JSON inválido' }, { status: 400 });
  const u = body.uplink_message;
  const d = u ? { ...(u.decoded_payload ?? {}), device_id: body.end_device_ids?.device_id, ts: u.received_at, rssi: u.rx_metadata?.[0]?.rssi } : body;
  const temp = [d.temp, d.temp_out, d.temperature, d.temp_c].filter((v) => v !== null && v !== undefined && v !== '').map(Number).find((n) => Number.isFinite(n));
  if (temp === undefined || temp < -40 || temp > 70) return NextResponse.json({ ok: false, error: 'Falta una temperatura exterior válida (temp, entre -40 y 70 °C)' }, { status: 422 });
  const h = Number(d.humidity);
  const ts = d.ts && !isNaN(Date.parse(d.ts)) ? new Date(d.ts).toISOString() : undefined;
  const outdoor = saveRealOutdoor({ temp: Math.round(temp * 10) / 10, humidity: Number.isFinite(h) ? h : null, device_id: d.device_id ?? null, rssi: Number.isFinite(Number(d.rssi)) ? Number(d.rssi) : null, ts });
  return NextResponse.json({ ok: true, outdoor });
}
