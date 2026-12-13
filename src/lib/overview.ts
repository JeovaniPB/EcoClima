import { getRooms, getSettings, listAlerts, listReadings, summarize } from './db';
import type { Reading, Room, Settings, Summary } from './types';

export type RoomStatus = 'ok' | 'warning' | 'critical' | 'idle';

export interface RoomOverview {
  room: Room;
  latest: Reading | null;
  summary: Summary;
  score: number; // 0–100: % de muestras de 24 h sin desperdicio
  status: RoomStatus;
  spark: number[]; // temp interior (últimas ~36 muestras)
  waste_by_hour: number[]; // 24 celdas, kWh desperdiciados por hora (la última = hora actual)
}

export function roomStatus(r: Reading | null, s: Settings): RoomStatus {
  if (!r) return 'idle';
  const delta = r.temp_out - r.temp_in;
  const occ = r.presence || r.people > 0;
  if ((r.ac_on && !occ && r.empty_minutes >= s.empty_minutes) || (r.door_open && r.ac_on && r.door_open_minutes >= s.door_minutes * 2) || r.temp_in >= 30) return 'critical';
  if ((r.door_open && r.ac_on && r.door_open_minutes >= s.door_minutes) || delta >= s.delta_critical || r.temp_in >= 28) return 'warning';
  return 'ok';
}

export async function buildOverview(): Promise<{ rooms: RoomOverview[]; settings: Settings }> {
  const [settings, rooms] = await Promise.all([getSettings(), getRooms()]);
  const out = await Promise.all(rooms.map(async (room): Promise<RoomOverview> => {
    const [series, summary] = await Promise.all([listReadings(room.id, 24), summarize(room.id, 24, settings)]);
    const latest = series.at(-1) ?? null;
    const ok = series.filter((r) => r.waste_kw === 0).length;
    const buckets = new Array(24).fill(0);
    const now = Date.now();
    series.forEach((r, i) => {
      const next = series[i + 1] ? Date.parse(series[i + 1].ts) : now;
      const dtH = Math.min((next - Date.parse(r.ts)) / 3600_000, 0.25);
      const idx = 23 - Math.floor((now - Date.parse(r.ts)) / 3600_000);
      if (idx >= 0 && idx < 24) buckets[idx] += r.waste_kw * dtH;
    });
    return {
      room, latest, summary,
      score: series.length ? Math.round((ok / series.length) * 100) : 100,
      status: roomStatus(latest, settings),
      spark: series.slice(-36).map((r) => r.temp_in),
      waste_by_hour: buckets.map((n) => Math.round(n * 100) / 100),
    };
  }));
  return { rooms: out, settings };
}

export async function alertsLast24h(): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  return (await listAlerts('alerts', 500)).filter((a) => a.ts >= since).length;
}
