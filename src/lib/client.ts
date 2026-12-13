'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AlertEvent, HealthReport, Outdoor, Reading, Room, Settings, Summary } from './types';
import type { RoomOverview } from './overview';

export interface TelemetryData { room: string; rooms: Room[]; latest: Reading | null; series: Reading[]; summary: Summary }

export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json', ...init?.headers } });
  return r.json();
}

/** Sondeo periódico (4 s) de telemetría, eventos, salud y ajustes. */
export function useDashboard(room: string | null, hours: number, filter: string) {
  const [tele, setTele] = useState<TelemetryData | null>(null);
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [n8nEnv, setN8nEnv] = useState(false);
  const [overview, setOverview] = useState<{ rooms: RoomOverview[]; alerts24h: number; outdoor: Outdoor } | null>(null);
  const args = useRef({ room, hours, filter });
  args.current = { room, hours, filter };

  const refresh = useCallback(async () => {
    const { room, hours, filter } = args.current;
    try {
      const [t, e, h, s, o] = await Promise.all([
        api<TelemetryData>(`/api/telemetry?hours=${hours}${room ? `&room=${room}` : ''}`),
        api<{ events: AlertEvent[] }>(`/api/events?filter=${filter}&limit=200`),
        api<HealthReport>('/api/health'),
        api<{ settings: Settings; n8n_from_env: boolean }>('/api/settings'),
        api<{ rooms: RoomOverview[]; alerts24h: number; outdoor: Outdoor }>('/api/overview'),
      ]);
      setTele(t); setEvents(e.events); setHealth(h); setSettings(s.settings); setN8nEnv(s.n8n_from_env); setOverview(o);
    } catch { /* red caída: se reintenta */ }
  }, []);

  useEffect(() => { refresh(); const id = setInterval(refresh, 4000); return () => clearInterval(id); }, [refresh]);
  useEffect(() => { refresh(); }, [room, hours, filter, refresh]);
  return { tele, events, health, settings, n8nEnv, overview, refresh, setSettings };
}
