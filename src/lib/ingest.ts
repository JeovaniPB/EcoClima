import { detectAlerts } from './energy';
import { getRooms, getSettings, insertAlert, insertReading, markNotified, recentAlert } from './db';
import { sendToN8n } from './n8n';
import { currentOutdoor } from './outdoor';
import type { AlertEvent, IngestPayload, RawIngest, Reading } from './types';

const COOLDOWN_S = 30; // evita duplicar la misma alerta/sala en ráfagas

/** Convierte un uplink crudo de TTN v3 (o un payload ya normalizado) a IngestPayload. */
export function normalize(body: Record<string, any>): RawIngest | string {
  let b = body;
  if (body.uplink_message) {
    const u = body.uplink_message, d = u.decoded_payload ?? {}, m = u.rx_metadata?.[0] ?? {};
    b = { source: 'ttn', device_id: body.end_device_ids?.device_id, ts: u.received_at ?? body.received_at, rssi: m.rssi, snr: m.snr, gateway_id: m.gateway_ids?.gateway_id, ...d };
  }
  const n = (v: unknown) => (v === undefined || v === null || v === '' ? NaN : Number(v));
  if (!['simulation', 'ttn'].includes(b.source)) return 'source debe ser "simulation" o "ttn"';
  if (typeof b.room_id !== 'string' || !b.room_id) return 'room_id requerido';
  if (!Number.isFinite(n(b.temp_in))) return 'temp_in numérico requerido (temp_out es opcional: se toma de la estación exterior)';
  const opt = (v: unknown) => (Number.isFinite(n(v)) ? n(v) : undefined);
  return {
    source: b.source, room_id: b.room_id, device_id: b.device_id, ts: b.ts && !isNaN(Date.parse(b.ts)) ? new Date(b.ts).toISOString() : new Date().toISOString(),
    temp_in: n(b.temp_in), temp_out: opt(b.temp_out), humidity: opt(b.humidity), presence: !!b.presence, people: opt(b.people),
    door_open: !!b.door_open, door_open_minutes: opt(b.door_open_minutes), empty_minutes: opt(b.empty_minutes), ac_on: b.ac_on === undefined ? true : !!b.ac_on,
    rssi: opt(b.rssi), snr: opt(b.snr), gateway_id: b.gateway_id,
  };
}

/** Completa temp_out con la estación exterior global cuando el sensor del aula no la trae. */
export function withOutdoor(raw: RawIngest): IngestPayload {
  return { ...raw, temp_out: raw.temp_out ?? currentOutdoor().temp };
}

/** Pipeline único para simulación y TTN: guarda lectura, evalúa reglas, crea alertas y notifica a n8n. */
export async function processReading(payload: IngestPayload, opts: { logInfo?: boolean } = {}): Promise<{ reading: Reading; alerts: AlertEvent[] }> {
  const [settings, rooms] = await Promise.all([getSettings(), getRooms()]);
  const room = rooms.find((r) => r.id === payload.room_id);
  const reading = await insertReading(payload, settings);
  const alerts: AlertEvent[] = [];
  const detected = detectAlerts(payload, settings, room?.name ?? payload.room_id);
  for (const d of detected) {
    if (await recentAlert(payload.room_id, d.type, COOLDOWN_S)) continue;
    const alert = await insertAlert({ ts: reading.ts, room_id: payload.room_id, source: payload.source, ...d });
    if (settings.auto_notify) {
      const res = await sendToN8n(alert, room, reading, settings);
      await markNotified(alert.id, res.status, res.detail);
      Object.assign(alert, { notified: res.status !== 'error', notify_status: res.status, notify_detail: res.detail });
    }
    alerts.push(alert);
  }
  if (!detected.length && (opts.logInfo || payload.source === 'ttn')) {
    alerts.push(await insertAlert({
      ts: reading.ts, room_id: payload.room_id, source: payload.source, type: 'info', severity: 'info',
      message: payload.source === 'ttn'
        ? `Uplink TTN de ${payload.device_id ?? 'dispositivo'} — RSSI ${payload.rssi ?? '—'} dBm, SNR ${payload.snr ?? '—'} dB`
        : `Condición normal / eficiente en ${room?.name ?? payload.room_id}`,
    }));
  }
  return { reading, alerts };
}
