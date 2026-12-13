import { getOutdoor, setOutdoor } from './db';
import { outdoorTemp } from './sim';
import type { Outdoor } from './types';

const REAL_TTL_MS = 30 * 60_000; // un sensor exterior real se considera vigente 30 min
const SIM_TTL_MS = 60_000; // la lectura simulada se comparte entre aulas durante 1 min

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Estación exterior global: todas las aulas leen la MISMA temperatura exterior.
 * Si hay un sensor TTN reciente se usa ese dato; si no, se simula el clima del Istmo.
 */
export function currentOutdoor(now = new Date()): Outdoor {
  const o = getOutdoor();
  const age = o ? now.getTime() - Date.parse(o.ts) : Infinity;
  if (o && o.source === 'ttn' && age < REAL_TTL_MS) return o;
  if (o && o.source === 'simulation' && age < SIM_TTL_MS) return o;
  const sim: Outdoor = { temp: r1(outdoorTemp(now) + (Math.random() - 0.5)), humidity: Math.round(40 + Math.random() * 20), ts: now.toISOString(), source: 'simulation', device_id: 'sim-exterior', rssi: null };
  setOutdoor(sim);
  return sim;
}

export function saveRealOutdoor(o: Omit<Outdoor, 'source' | 'ts'> & { ts?: string }): Outdoor {
  const full: Outdoor = { ...o, ts: o.ts ?? new Date().toISOString(), source: 'ttn' };
  setOutdoor(full);
  return full;
}
