import { NextRequest, NextResponse } from 'next/server';
import { getSettings, listAlerts, listReadings } from '@/lib/db';

export const dynamic = 'force-dynamic';

const cell = (v: unknown) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  return '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
};

/** GET /api/export?type=readings|events&room=aula-a1&hours=24 → CSV (UTF-8 con BOM, abre bien en Excel). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const type = q.get('type') === 'events' ? 'events' : 'readings';
  const hours = Math.min(Math.max(Number(q.get('hours')) || 24, 1), 72);
  const room = q.get('room') || (await getSettings()).sim_room;
  const rows = type === 'events'
    ? (await listAlerts('all', 500, room)).map((a) => ({ fecha: a.ts, sala: a.room_id, tipo: a.type, severidad: a.severity, mensaje: a.message, origen: a.source, telegram: a.notify_status }))
    : (await listReadings(room, hours)).map((r) => ({ fecha: r.ts, sala: r.room_id, origen: r.source, temp_interior: r.temp_in, temp_exterior: r.temp_out, humedad: r.humidity, personas: r.people, puerta_abierta: r.door_open, min_puerta: r.door_open_minutes, ac_encendido: r.ac_on, min_vacia: r.empty_minutes, desperdicio_kw: r.waste_kw, ahorro_kw: r.saved_kw }));
  return new NextResponse(csv(rows), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="ecoclima-${type}-${room}.csv"` } });
}
