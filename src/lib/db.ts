import { Pool } from 'pg';
import { DEFAULT_SETTINGS, estimatePower } from './energy';
import { DEFAULT_ROOMS, buildHistory } from './sim';
import type { AlertEvent, IngestPayload, NotifyStatus, Outdoor, Reading, Room, Settings, Source, Summary } from './types';

/** Almacén unificado: PostgreSQL real si DATABASE_URL conecta; si no, memoria (modo de prueba). */
interface Mem {
  readings: Reading[]; alerts: AlertEvent[]; settings: Settings; rooms: Room[]; seq: number;
  pg: { pool: Pool | null; state: 'connected' | 'fallback' | 'error'; detail: string; tried: boolean };
  lastNotify: { status: NotifyStatus; at: string | null };
  outdoor?: Outdoor | null;
}
const g = globalThis as unknown as { __eco?: Mem };
const mem: Mem = (g.__eco ??= (() => {
  const m: Mem = {
    readings: [], alerts: [], settings: { ...DEFAULT_SETTINGS }, rooms: [...DEFAULT_ROOMS], seq: 1,
    pg: { pool: null, state: 'fallback', detail: 'DATABASE_URL no definida: usando memoria (datos de demo)', tried: false },
    lastNotify: { status: 'none', at: null },
  };
  for (const r of DEFAULT_ROOMS) for (const p of buildHistory(r)) m.readings.push(toReading(m.seq++, p, m.settings));
  m.readings.sort((a, b) => a.ts.localeCompare(b.ts));
  return m;
})());

function toReading(id: number, p: IngestPayload, s: Settings): Reading {
  const e = estimatePower(p, s);
  return {
    id, ts: p.ts ?? new Date().toISOString(), source: p.source, room_id: p.room_id, device_id: p.device_id ?? null,
    temp_in: p.temp_in, temp_out: p.temp_out, humidity: p.humidity ?? null, presence: p.presence, people: p.people ?? 0,
    door_open: p.door_open, door_open_minutes: p.door_open_minutes ?? 0, empty_minutes: p.empty_minutes ?? 0, ac_on: p.ac_on,
    rssi: p.rssi ?? null, snr: p.snr ?? null, gateway_id: p.gateway_id ?? null, ...e,
  };
}

async function pool(): Promise<Pool | null> {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (mem.pg.tried) return mem.pg.pool;
  mem.pg.tried = true;
  try {
    const p = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 3000 });
    await p.query('SELECT 1 FROM telemetry LIMIT 1');
    const { rows } = await p.query('SELECT data FROM settings WHERE id = 1');
    if (!rows[0]) await p.query('INSERT INTO settings (id, data) VALUES (1, $1)', [DEFAULT_SETTINGS]);
    mem.pg = { pool: p, state: 'connected', detail: 'PostgreSQL conectado', tried: true };
  } catch (e) {
    mem.pg = { pool: null, state: 'error', detail: `Sin conexión (${(e as Error).message}); usando memoria`, tried: true };
    // permite reintento a los 30 s
    setTimeout(() => { mem.pg.tried = false; }, 30_000).unref?.();
  }
  return mem.pg.pool;
}

export async function dbState() { await pool(); return { state: mem.pg.state, detail: mem.pg.detail }; }
export const lastNotify = () => mem.lastNotify;
export function setLastNotify(status: NotifyStatus) { mem.lastNotify = { status, at: new Date().toISOString() }; }

export async function getRooms(): Promise<Room[]> {
  const p = await pool();
  if (p) { const { rows } = await p.query('SELECT id, name, profile, capacity FROM rooms ORDER BY name'); if (rows.length) return rows; }
  return mem.rooms;
}

export async function addRoom(room: Room): Promise<void> {
  const p = await pool();
  if (p) await p.query('INSERT INTO rooms (id, name, profile, capacity) VALUES ($1,$2,$3,$4)', [room.id, room.name, room.profile, room.capacity]);
  else mem.rooms.push(room);
}

/** Elimina el aula con sus lecturas y alertas. */
export async function removeRoom(id: string): Promise<void> {
  const p = await pool();
  if (p) {
    const c = await p.connect();
    try {
      await c.query('BEGIN');
      await c.query('DELETE FROM alerts WHERE room_id=$1', [id]);
      await c.query('DELETE FROM telemetry WHERE room_id=$1', [id]);
      await c.query('DELETE FROM rooms WHERE id=$1', [id]);
      await c.query('COMMIT');
    } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  } else mem.rooms = mem.rooms.filter((r) => r.id !== id);
  mem.readings = mem.readings.filter((r) => r.room_id !== id);
  mem.alerts = mem.alerts.filter((a) => a.room_id !== id);
}

export const getOutdoor = (): Outdoor | null => mem.outdoor ?? null;
export function setOutdoor(o: Outdoor) { mem.outdoor = o; }

export async function getSettings(): Promise<Settings> {
  const p = await pool();
  if (p) { const { rows } = await p.query('SELECT data FROM settings WHERE id = 1'); if (rows[0]) return { ...DEFAULT_SETTINGS, ...rows[0].data }; }
  return mem.settings;
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  const p = await pool();
  if (p) await p.query('INSERT INTO settings (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = $1', [next]);
  mem.settings = next;
  return next;
}

export async function insertReading(payload: IngestPayload, s: Settings): Promise<Reading> {
  const p = await pool();
  const base = toReading(mem.seq++, payload, s);
  if (p) {
    const { rows } = await p.query(
      `INSERT INTO telemetry (ts, source, room_id, device_id, temp_in, temp_out, humidity, presence, people, door_open, door_open_minutes, empty_minutes, ac_on, rssi, snr, gateway_id, waste_kw, saved_kw)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
      [base.ts, base.source, base.room_id, base.device_id, base.temp_in, base.temp_out, base.humidity, base.presence, base.people, base.door_open, base.door_open_minutes, base.empty_minutes, base.ac_on, base.rssi, base.snr, base.gateway_id, base.waste_kw, base.saved_kw]);
    base.id = Number(rows[0].id);
    return base;
  }
  mem.readings.push(base);
  if (mem.readings.length > 20_000) mem.readings.splice(0, mem.readings.length - 20_000);
  return base;
}

const num = (r: Record<string, unknown>) => ({ ...r, id: Number(r.id), temp_in: Number(r.temp_in), temp_out: Number(r.temp_out), waste_kw: Number(r.waste_kw), saved_kw: Number(r.saved_kw), ts: new Date(r.ts as string).toISOString() }) as unknown as Reading;

export async function listReadings(room: string, hours: number): Promise<Reading[]> {
  const p = await pool();
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  if (p) { const { rows } = await p.query('SELECT * FROM telemetry WHERE room_id=$1 AND ts>=$2 ORDER BY ts', [room, since]); return rows.map(num); }
  return mem.readings.filter((r) => r.room_id === room && r.ts >= since).sort((a, b) => a.ts.localeCompare(b.ts));
}

export async function lastUplink(source: Source): Promise<string | null> {
  const p = await pool();
  if (p) { const { rows } = await p.query('SELECT max(ts) AS ts FROM telemetry WHERE source=$1', [source]); return rows[0]?.ts ? new Date(rows[0].ts).toISOString() : null; }
  const l = [...mem.readings].reverse().find((r) => r.source === source);
  return l?.ts ?? null;
}

export async function recentAlert(room: string, type: string, seconds: number): Promise<boolean> {
  const since = new Date(Date.now() - seconds * 1000).toISOString();
  const p = await pool();
  if (p) { const { rows } = await p.query('SELECT 1 FROM alerts WHERE room_id=$1 AND type=$2 AND ts>=$3 LIMIT 1', [room, type, since]); return rows.length > 0; }
  return mem.alerts.some((a) => a.room_id === room && a.type === type && a.ts >= since);
}

export async function insertAlert(a: Omit<AlertEvent, 'id' | 'notified' | 'notified_at' | 'notify_status' | 'notify_detail'>): Promise<AlertEvent> {
  const full: AlertEvent = { ...a, id: mem.seq++, notified: false, notified_at: null, notify_status: 'none', notify_detail: null };
  const p = await pool();
  if (p) {
    const { rows } = await p.query('INSERT INTO alerts (ts, room_id, type, severity, message, source) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [a.ts, a.room_id, a.type, a.severity, a.message, a.source]);
    full.id = Number(rows[0].id);
  } else mem.alerts.unshift(full);
  return full;
}

export async function markNotified(id: number, status: NotifyStatus, detail: string): Promise<void> {
  const at = new Date().toISOString();
  setLastNotify(status);
  const p = await pool();
  const notified = status === 'sent' || status === 'simulated';
  if (p) { await p.query('UPDATE alerts SET notified=$2, notified_at=$3, notify_status=$4, notify_detail=$5 WHERE id=$1', [id, notified, at, status, detail]); return; }
  const a = mem.alerts.find((x) => x.id === id);
  if (a) Object.assign(a, { notified, notified_at: at, notify_status: status, notify_detail: detail });
}

export async function listAlerts(filter: string, limit = 100, room?: string): Promise<AlertEvent[]> {
  const p = await pool();
  const where: string[] = []; const params: unknown[] = [];
  if (filter === 'alerts') where.push(`type <> 'info'`);
  if (filter === 'simulation' || filter === 'ttn') { params.push(filter); where.push(`source = $${params.length}`); }
  if (room) { params.push(room); where.push(`room_id = $${params.length}`); }
  if (p) {
    params.push(limit);
    const { rows } = await p.query(`SELECT * FROM alerts ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ts DESC LIMIT $${params.length}`, params);
    return rows.map((r) => ({ ...r, id: Number(r.id), ts: new Date(r.ts).toISOString(), notified_at: r.notified_at ? new Date(r.notified_at).toISOString() : null }));
  }
  return mem.alerts
    .filter((a) => (filter !== 'alerts' || a.type !== 'info') && (filter !== 'simulation' && filter !== 'ttn' || a.source === filter) && (!room || a.room_id === room))
    .sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, limit);
}

export async function summarize(room: string, hours: number, s: Settings): Promise<Summary> {
  const rows = await listReadings(room, hours);
  let waste = 0, saved = 0;
  for (let i = 0; i < rows.length; i++) {
    const next = rows[i + 1] ? Date.parse(rows[i + 1].ts) : Date.now();
    const dtH = Math.min((next - Date.parse(rows[i].ts)) / 3600_000, 15 / 60); // máx. 15 min por muestra
    waste += rows[i].waste_kw * dtH; saved += rows[i].saved_kw * dtH;
  }
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const active = (await listAlerts('alerts', 200, room)).filter((a) => a.ts >= since).length;
  const r = (n: number) => Math.round(n * 100) / 100;
  return { waste_kwh: r(waste), waste_mxn: r(waste * s.tariff_mxn_kwh), saved_kwh: r(saved), saved_mxn: r(saved * s.tariff_mxn_kwh), active_alerts: active, window_hours: hours };
}
