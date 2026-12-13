import type { AlertEvent, AlertType, NotifyStatus, Reading, Room, Settings } from './types';
import type { RoomOverview } from './overview';

export const n8nUrl = (s: Settings) => process.env.N8N_ALERT_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL || s.n8n_url || '';

const esc = (t: string | number) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = (k: string, v: string, w = 10) => `${k.padEnd(w)}${v}`;
const mxn = (n: number) => `$${n.toFixed(2)}`;

const HEAD = {
  critical: { dot: '🔴', label: 'CRÍTICA' },
  warning: { dot: '🟠', label: 'ADVERTENCIA' },
  info: { dot: '🔵', label: 'INFORMATIVA' },
} as const;

const TITLE: Record<AlertType, string> = {
  door_open: 'Fuga térmica por puerta abierta',
  empty_ac: 'Aire acondicionado en aula vacía',
  high_delta: 'Alta carga térmica',
  info: 'Aviso del sistema',
};

/** Qué debe hacer la persona que recibe el mensaje. */
export const ACTION: Record<AlertType, string> = {
  door_open: 'Cierra la puerta o pide a quien esté dentro que lo haga. Cada minuto abierta el A/C trabaja contra el calor del Istmo.',
  empty_ac: 'Apaga el A/C del aula. Nadie la usa y el equipo sigue consumiendo.',
  high_delta: 'Revisa que ventanas y puertas estén cerradas y que el A/C alcance su temperatura objetivo. Si se repite, programa una revisión del equipo.',
  info: 'Sin acción requerida.',
};

const bar = (value: number, max: number, len = 10) => {
  const n = Math.max(0, Math.min(len, Math.round((value / max) * len)));
  return '█'.repeat(n) + '░'.repeat(len - n);
};

export const dashboardUrl = () => (process.env.DASHBOARD_URL || '').replace(/\/$/, '');

function footer(source: string, ts: string) {
  const when = new Date(ts).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  const url = dashboardUrl();
  return [`<i>${source === 'ttn' ? 'Sensor LoRaWAN (TTN)' : 'Simulación'} · ${when}</i>`, url ? `<a href="${esc(url)}">Abrir panel de EcoClima</a>` : ''].filter(Boolean).join('\n');
}

/** Mensaje de alerta para Telegram (parse_mode HTML). n8n lo usa tal cual: {{$json.body.telegram_text}} */
export function telegramText(a: AlertEvent, room: Room | undefined, r: Reading | undefined, s: Settings, test = false): string {
  const h = HEAD[a.severity];
  const name = room?.name ?? a.room_id;
  const out: string[] = [];
  out.push(`${h.dot} <b>${test ? 'PRUEBA · ' : ''}Alerta ${h.label}</b>`);
  out.push(`<b>${esc(name)}</b> — ${TITLE[a.type]}`);
  out.push('');
  out.push(esc(a.message));

  if (r) {
    const delta = r.temp_out - r.temp_in;
    const occ = r.presence || r.people > 0;
    const perHour = r.waste_kw * s.tariff_mxn_kwh;
    out.push('');
    out.push('<pre>' + [
      pad('Interior', `${r.temp_in.toFixed(1)} °C`),
      pad('Exterior', `${r.temp_out.toFixed(1)} °C`),
      pad('ΔT', `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} °C  ${bar(delta, s.delta_critical + 4)}`),
      pad('Personas', occ ? `${r.people}` : 'Vacía'),
      pad('Puerta', r.door_open ? `Abierta ${r.door_open_minutes} min` : 'Cerrada'),
      pad('A/C', r.ac_on ? 'Encendido' : 'Apagado'),
      r.rssi != null ? pad('Señal', `${r.rssi} dBm · SNR ${r.snr ?? '—'}`) : '',
    ].filter(Boolean).join('\n') + '</pre>');
    if (r.waste_kw > 0) {
      out.push(`💸 Se están perdiendo <b>${r.waste_kw} kW</b> ≈ <b>${mxn(perHour)}/h</b> — ${mxn(perHour * 8)} en una jornada de 8 h.`);
    }
  }
  if (a.type !== 'info') out.push(`\n✅ <b>Qué hacer:</b> ${ACTION[a.type]}`);
  out.push('');
  out.push(footer(a.source, a.ts));
  return out.join('\n');
}

/** Resumen diario de todas las salas, listo para Telegram. */
export function summaryText(rooms: RoomOverview[], s: Settings, alerts24h: number): string {
  const waste = rooms.reduce((t, r) => t + r.summary.waste_mxn, 0);
  const saved = rooms.reduce((t, r) => t + r.summary.saved_mxn, 0);
  const wasteKwh = rooms.reduce((t, r) => t + r.summary.waste_kwh, 0);
  const avg = rooms.length ? Math.round(rooms.reduce((t, r) => t + r.score, 0) / rooms.length) : 0;
  const worst = [...rooms].sort((a, b) => b.summary.waste_mxn - a.summary.waste_mxn)[0];
  const lines = rooms.map((r) => {
    const st = r.status === 'critical' ? '🔴' : r.status === 'warning' ? '🟠' : '🟢';
    return `${st} ${r.room.name.padEnd(24).slice(0, 24)} ${String(r.score).padStart(3)}%  ${mxn(r.summary.waste_mxn).padStart(8)}`;
  });
  const url = dashboardUrl();
  return [
    '📊 <b>Resumen EcoClima · últimas 24 h</b>',
    '',
    `Eficiencia global <b>${avg}%</b>  <code>${bar(avg, 100, 12)}</code>`,
    `💸 Desperdicio: <b>${mxn(waste)}</b> (${wasteKwh.toFixed(1)} kWh)`,
    `🌱 Ahorro por A/C apagado: <b>${mxn(saved)}</b>`,
    `🔔 Alertas registradas: <b>${alerts24h}</b>`,
    '',
    '<pre>' + lines.join('\n') + '</pre>',
    worst && worst.summary.waste_mxn > 0 ? `\n👉 Mayor pérdida: <b>${esc(worst.room.name)}</b> (${mxn(worst.summary.waste_mxn)}). Empieza por ahí.` : '\n👏 Sin pérdidas relevantes en ninguna sala.',
    url ? `\n<a href="${esc(url)}">Abrir panel de EcoClima</a>` : '',
  ].filter((l) => l !== undefined).join('\n');
}

export interface NotifyResult { status: NotifyStatus; httpStatus?: number; detail: string; payload: unknown }

async function post(payload: unknown, s: Settings): Promise<NotifyResult> {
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

export function sendToN8n(a: AlertEvent, room: Room | undefined, r: Reading | undefined, s: Settings, test = false): Promise<NotifyResult> {
  return post({
    event: test ? 'ecoclima.alert.test' : 'ecoclima.alert',
    alert: a,
    room: room ?? { id: a.room_id },
    metrics: r && { temp_in: r.temp_in, temp_out: r.temp_out, delta_t: +(r.temp_out - r.temp_in).toFixed(1), presence: r.presence, people: r.people, door_open: r.door_open, ac_on: r.ac_on, rssi: r.rssi, snr: r.snr },
    estimate: r && { waste_kw: r.waste_kw, cost_mxn_per_hour: +(r.waste_kw * s.tariff_mxn_kwh).toFixed(2) },
    telegram_text: telegramText(a, room, r, s, test),
  }, s);
}

export function sendSummaryToN8n(rooms: RoomOverview[], alerts24h: number, s: Settings): Promise<NotifyResult> {
  return post({ event: 'ecoclima.summary', rooms: rooms.map((r) => ({ id: r.room.id, name: r.room.name, score: r.score, status: r.status, ...r.summary })), telegram_text: summaryText(rooms, s, alerts24h) }, s);
}
