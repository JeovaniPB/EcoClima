import type { AlertType, IngestPayload, Reading, Severity, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  door_minutes: 5,
  empty_minutes: 10,
  delta_critical: 10,
  tariff_mxn_kwh: 2.8,
  ac_power_kw: 3.5,
  door_leak_factor: 0.35,
  auto_notify: true,
  n8n_url: '',
  sim_mode: 'auto',
  sim_interval_s: 5,
  sim_profile: 'aula',
  sim_room: 'aula-a1',
};

export const isOccupied = (p: Pick<IngestPayload, 'presence' | 'people'>) => p.presence || (p.people ?? 0) > 0;

/** Potencia (kW) desperdiciada y ahorrada en el instante de la lectura. */
export function estimatePower(p: IngestPayload, s: Settings): { waste_kw: number; saved_kw: number } {
  const occ = isOccupied(p);
  let waste = 0;
  let saved = 0;
  if (p.ac_on && !occ && (p.empty_minutes ?? 0) >= s.empty_minutes) waste += s.ac_power_kw;
  if (p.ac_on && p.door_open && (p.door_open_minutes ?? 0) >= s.door_minutes) waste += s.ac_power_kw * s.door_leak_factor;
  if (!p.ac_on && !occ && !p.door_open) saved += s.ac_power_kw; // A/C apagado en aula vacía
  return { waste_kw: Math.round(waste * 100) / 100, saved_kw: Math.round(saved * 100) / 100 };
}

export interface Detected { type: AlertType; severity: Severity; message: string }

export function detectAlerts(p: IngestPayload, s: Settings, roomName: string): Detected[] {
  const out: Detected[] = [];
  const delta = Math.round((p.temp_out - p.temp_in) * 10) / 10;
  if (p.door_open && (p.door_open_minutes ?? 0) >= s.door_minutes && p.ac_on) {
    const m = p.door_open_minutes ?? 0;
    out.push({ type: 'door_open', severity: m >= s.door_minutes * 2 ? 'critical' : 'warning', message: `Puerta abierta ${m} min con A/C encendido en ${roomName} (fuga térmica)` });
  }
  if (p.ac_on && !isOccupied(p) && (p.empty_minutes ?? 0) >= s.empty_minutes) {
    out.push({ type: 'empty_ac', severity: 'critical', message: `${roomName} vacía ${p.empty_minutes} min con A/C encendido` });
  }
  if (delta >= s.delta_critical || p.temp_in >= 28) {
    out.push({ type: 'high_delta', severity: delta >= s.delta_critical + 4 || p.temp_in >= 30 ? 'critical' : 'warning', message: `Alta carga térmica en ${roomName}: ΔT ${delta} °C (int ${p.temp_in} °C / ext ${p.temp_out} °C)` });
  }
  return out;
}

export interface Advice { tone: 'ok' | 'warn' | 'bad'; title: string; text: string }

/** Una sola recomendación accionable para el aula, según su última lectura. */
export function advice(r: Reading, s: Settings): Advice {
  const occ = r.presence || r.people > 0;
  const perHour = (kw: number) => `$${(kw * s.tariff_mxn_kwh).toFixed(2)}/h`;
  if (r.ac_on && !occ && r.empty_minutes >= s.empty_minutes)
    return { tone: 'bad', title: 'Apaga el A/C', text: `Lleva ${r.empty_minutes} min vacía y pierde ${perHour(r.waste_kw || s.ac_power_kw)}.` };
  if (r.ac_on && r.door_open && r.door_open_minutes >= s.door_minutes)
    return { tone: 'bad', title: 'Cierra la puerta', text: `${r.door_open_minutes} min abierta: el A/C pelea contra ${r.temp_out.toFixed(0)} °C de afuera (${perHour(r.waste_kw || s.ac_power_kw * s.door_leak_factor)}).` };
  if (r.temp_in >= 28)
    return { tone: 'warn', title: 'Aula demasiado caliente', text: `${r.temp_in.toFixed(1)} °C adentro. Revisa ventanas y que el A/C alcance su temperatura.` };
  if (r.door_open && r.ac_on)
    return { tone: 'warn', title: 'Puerta abierta', text: `Se avisará si pasa de ${s.door_minutes} min.` };
  if (!r.ac_on && !occ)
    return { tone: 'ok', title: 'Ahorrando', text: `A/C apagado en aula vacía: ${perHour(s.ac_power_kw)} que no se gasta.` };
  return { tone: 'ok', title: 'Todo en orden', text: occ ? `${r.people} persona(s) con ${r.temp_in.toFixed(1)} °C: confort sin desperdicio.` : 'Sin desperdicio detectado.' };
}
