import { NextRequest, NextResponse } from 'next/server';
import { getRooms, getSettings } from '@/lib/db';
import { processReading } from '@/lib/ingest';
import { buildPayload } from '@/lib/sim';
import type { Scenario } from '@/lib/types';

export const dynamic = 'force-dynamic';
const SCENARIOS: Scenario[] = ['door_open', 'empty_ac', 'high_load', 'normal', 'ttn_event', 'auto'];

/** POST /api/simulation/trigger { scenario, room_id? } — genera una lectura simulada y la procesa como cualquier otra. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const scenario = b.scenario as Scenario;
  if (!SCENARIOS.includes(scenario)) return NextResponse.json({ ok: false, error: `scenario debe ser uno de ${SCENARIOS.join(', ')}` }, { status: 422 });
  const [settings, rooms] = await Promise.all([getSettings(), getRooms()]);
  const room = rooms.find((r) => r.id === (b.room_id ?? settings.sim_room)) ?? rooms[0];
  // El perfil seleccionado en el panel modifica el comportamiento térmico/capacidad de la sala simulada
  const profileRoom = { ...room, profile: settings.sim_profile };
  if (scenario === 'auto' && settings.sim_mode !== 'auto') return NextResponse.json({ ok: true, skipped: 'modo TTN Live: simulación automática en pausa' });
  const { reading, alerts } = await processReading(buildPayload(profileRoom, scenario), { logInfo: scenario !== 'auto' });
  return NextResponse.json({ ok: true, scenario, reading, alerts });
}
