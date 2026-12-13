import { NextRequest, NextResponse } from 'next/server';
import { addRoom, getRooms, getSettings, insertReading, removeRoom, saveSettings } from '@/lib/db';
import { buildHistory } from '@/lib/sim';
import type { Profile, Room } from '@/lib/types';

export const dynamic = 'force-dynamic';
const MAX_ROOMS = 12;
const PROFILES: Profile[] = ['aula', 'laboratorio', 'auditorio'];

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'aula';

export async function GET() {
  return NextResponse.json({ rooms: await getRooms() });
}

/** POST /api/rooms { name, profile, capacity, demo? } — da de alta un aula. `demo` carga 24 h de datos de ejemplo. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const capacity = Math.round(Number(b.capacity));
  if (name.length < 2 || name.length > 40) return NextResponse.json({ ok: false, error: 'El nombre debe tener entre 2 y 40 caracteres' }, { status: 422 });
  if (!PROFILES.includes(b.profile)) return NextResponse.json({ ok: false, error: 'Perfil inválido' }, { status: 422 });
  if (!Number.isFinite(capacity) || capacity < 1 || capacity > 500) return NextResponse.json({ ok: false, error: 'La capacidad debe estar entre 1 y 500' }, { status: 422 });
  const rooms = await getRooms();
  if (rooms.length >= MAX_ROOMS) return NextResponse.json({ ok: false, error: `Máximo ${MAX_ROOMS} aulas` }, { status: 409 });
  if (rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) return NextResponse.json({ ok: false, error: 'Ya existe un aula con ese nombre' }, { status: 409 });

  let id = slug(name);
  for (let i = 2; rooms.some((r) => r.id === id); i++) id = `${slug(name).slice(0, 28)}-${i}`;
  const room: Room = { id, name, profile: b.profile, capacity };
  await addRoom(room);
  if (b.demo) {
    const settings = await getSettings();
    for (const p of buildHistory(room)) await insertReading(p, settings);
  }
  return NextResponse.json({ ok: true, room }, { status: 201 });
}

/** DELETE /api/rooms?id=aula-a1 — elimina el aula con sus lecturas y alertas (siempre debe quedar al menos una). */
export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') ?? '';
  const rooms = await getRooms();
  if (!rooms.some((r) => r.id === id)) return NextResponse.json({ ok: false, error: 'Aula no encontrada' }, { status: 404 });
  if (rooms.length <= 1) return NextResponse.json({ ok: false, error: 'Debe quedar al menos un aula. Agrega la nueva antes de eliminar esta.' }, { status: 409 });
  await removeRoom(id);
  const settings = await getSettings();
  if (settings.sim_room === id) await saveSettings({ sim_room: rooms.find((r) => r.id !== id)!.id });
  return NextResponse.json({ ok: true });
}
