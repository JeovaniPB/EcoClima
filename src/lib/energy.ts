import type { AlertType, IngestPayload, Severity, Settings } from './types';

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
