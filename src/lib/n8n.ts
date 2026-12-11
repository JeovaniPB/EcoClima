import type { AlertEvent, NotifyStatus, Reading, Room, Settings } from './types';

export const n8nUrl = (s: Settings) => process.env.N8N_ALERT_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL || s.n8n_url || '';

const ICON = { critical: '🚨', warning: '⚠️', info: 'ℹ️' } as const;

/** Mensaje listo para Telegram (HTML parse_mode). n8n puede usarlo tal cual: {{$json.body.telegram_text}} */
export function telegramText(a: AlertEvent, room: Room | undefined, r: Reading | undefined, s: Settings): string {
  const delta = r ? (r.temp_out - r.temp_in).toFixed(1) : '—';
  const cost = r ? (r.waste_kw * s.tariff_mxn_kwh).toFixed(2) : '0.00';
  return [
    `${ICON[a.severity]} <b>EcoClima UNISTMO — ${a.severity.toUpperCase()}</b>`,
    `📍 <b>${room?.name ?? a.room_id}</b>`,
    a.message,
    r ? `🌡️ Int ${r.temp_in} °C · Ext ${r.temp_out} °C · ΔT ${delta} °C` : '',
    r ? `👥 ${r.presence ? `Ocupada (${r.people} pers.)` : 'Vacía'} · 🚪 ${r.door_open ? 'Puerta abierta' : 'Puerta cerrada'} · ❄️ A/C ${r.ac_on ? 'ON' : 'OFF'}` : '',
    r ? `💸 Desperdicio estimado: ${r.waste_kw} kW (≈ $${cost} MXN/h)` : '',
    `🛰️ Origen: ${a.source === 'ttn' ? 'TTN (LoRaWAN)' : 'Simulación'} · ${new Date(a.ts).toLocaleString('es-MX')}`,
  ].filter(Boolean).join('\n');
}

export interface NotifyResult { status: NotifyStatus; httpStatus?: number; detail: string; payload: unknown }

export async function sendToN8n(a: AlertEvent, room: Room | undefined, r: Reading | undefined, s: Settings, test = false): Promise<NotifyResult> {
  const payload = {
    event: test ? 'ecoclima.alert.test' : 'ecoclima.alert',
    alert: a,
    room: room ?? { id: a.room_id },
    metrics: r && { temp_in: r.temp_in, temp_out: r.temp_out, delta_t: +(r.temp_out - r.temp_in).toFixed(1), presence: r.presence, people: r.people, door_open: r.door_open, ac_on: r.ac_on, rssi: r.rssi, snr: r.snr },
    estimate: r && { waste_kw: r.waste_kw, cost_mxn_per_hour: +(r.waste_kw * s.tariff_mxn_kwh).toFixed(2) },
    telegram_text: telegramText(a, room, r, s),
  };
  const url = n8nUrl(s);
  if (!url) return { status: 'simulated', detail: 'N8N_WEBHOOK_URL no configurada: envío simulado (no se contactó a n8n)', payload };
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000) });
    const text = (await res.text()).slice(0, 300);
    return res.ok
      ? { status: 'sent', httpStatus: res.status, detail: `n8n respondió ${res.status}${text ? ': ' + text : ''}`, payload }
      : { status: 'error', httpStatus: res.status, detail: `n8n respondió ${res.status}: ${text}`, payload };
  } catch (e) {
    return { status: 'error', detail: `No se pudo contactar n8n: ${(e as Error).message}`, payload };
  }
}
