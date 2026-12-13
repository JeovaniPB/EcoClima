export type Source = 'simulation' | 'ttn';
export type AlertType = 'door_open' | 'empty_ac' | 'high_delta' | 'info';
export type Severity = 'info' | 'warning' | 'critical';
export type NotifyStatus = 'none' | 'sent' | 'simulated' | 'error';
export type Profile = 'aula' | 'laboratorio' | 'auditorio';
export type Scenario = 'door_open' | 'empty_ac' | 'high_load' | 'normal' | 'ttn_event' | 'auto';

/** Estación meteorológica global (un solo sensor exterior para todas las aulas). */
export interface Outdoor {
  temp: number;
  humidity: number | null;
  ts: string;
  source: Source;
  device_id: string | null;
  rssi: number | null;
}

export interface Room {
  id: string;
  name: string;
  profile: Profile;
  capacity: number;
}

/** Payload agnóstico del origen (lo que el Payload Formatter de TTN debe producir). */
export interface IngestPayload {
  source: Source;
  room_id: string;
  device_id?: string;
  ts?: string;
  temp_in: number;
  temp_out: number;
  humidity?: number;
  presence: boolean;
  people?: number; // conteo estimado por ultrasónicos
  door_open: boolean;
  door_open_minutes?: number;
  empty_minutes?: number;
  ac_on: boolean;
  rssi?: number;
  snr?: number;
  gateway_id?: string;
}

/** Lo que llega del sensor del aula: temp_out es opcional y, si falta, se toma de la estación exterior global. */
export type RawIngest = Omit<IngestPayload, 'temp_out'> & { temp_out?: number };

export interface Reading extends Required<Pick<IngestPayload, 'source' | 'room_id' | 'temp_in' | 'temp_out' | 'presence' | 'door_open' | 'ac_on'>> {
  id: number;
  ts: string;
  device_id: string | null;
  humidity: number | null;
  people: number;
  door_open_minutes: number;
  empty_minutes: number;
  rssi: number | null;
  snr: number | null;
  gateway_id: string | null;
  waste_kw: number;
  saved_kw: number;
}

export interface AlertEvent {
  id: number;
  ts: string;
  room_id: string;
  type: AlertType;
  severity: Severity;
  message: string;
  source: Source;
  notified: boolean;
  notified_at: string | null;
  notify_status: NotifyStatus;
  notify_detail: string | null;
}

export interface Settings {
  door_minutes: number; // minutos de puerta abierta para alertar
  empty_minutes: number; // minutos de aula vacía con A/C para alertar
  delta_critical: number; // ΔT (exterior - interior) crítico °C
  tariff_mxn_kwh: number; // tarifa estimada MXN/kWh
  ac_power_kw: number; // potencia nominal A/C
  door_leak_factor: number; // fracción de potencia perdida con puerta abierta
  auto_notify: boolean; // enviar alertas a n8n automáticamente
  n8n_url: string; // URL de webhook (si no hay env)
  sim_mode: 'auto' | 'ttn_live';
  sim_interval_s: number;
  sim_profile: Profile;
  sim_room: string;
}

export interface Summary {
  waste_kwh: number;
  waste_mxn: number;
  saved_kwh: number;
  saved_mxn: number;
  active_alerts: number;
  window_hours: number;
}

export interface HealthReport {
  status: 'ok' | 'degraded';
  time: string;
  services: {
    simulator: { mode: 'auto' | 'ttn_live'; interval_s: number };
    ttn: { ready: boolean; endpoint: string; auth: boolean; last_uplink: string | null };
    postgres: { state: 'connected' | 'fallback' | 'error'; detail: string };
    n8n: { configured: boolean; url: string | null; last_status: NotifyStatus; last_at: string | null };
  };
}
