import type { IngestPayload, Profile, Room, Scenario } from './types';

export const DEFAULT_ROOMS: Room[] = [
  { id: 'aula-a1', name: 'Aula A-1', profile: 'aula', capacity: 40 },
  { id: 'lab-computo', name: 'Laboratorio de Cómputo', profile: 'laboratorio', capacity: 25 },
  { id: 'auditorio', name: 'Auditorio Central', profile: 'auditorio', capacity: 120 },
];

const PROFILE = {
  aula: { heat: 0, perPerson: 0.04 },
  laboratorio: { heat: 1.5, perPerson: 0.06 },
  auditorio: { heat: 0.5, perPerson: 0.02 },
} satisfies Record<Profile, { heat: number; perPerson: number }>;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Temperatura exterior típica del Istmo (calor intenso, pico ~15:00). */
export function outdoorTemp(date: Date): number {
  const h = date.getHours() + date.getMinutes() / 60;
  return 31 + 7 * Math.sin((2 * Math.PI * (h - 9)) / 24);
}

/** Temperatura interior: A/C a ~24.5 °C + carga por personas + fuga por puerta. */
function indoorTemp(p: { profile: Profile; out: number; people: number; ac: boolean; doorMin: number }) {
  const cfg = PROFILE[p.profile];
  if (!p.ac) return round1(p.out - 3 + rnd(-0.4, 0.4));
  const leak = Math.min(p.doorMin * 0.35, 5);
  return round1(24.5 + cfg.heat + p.people * cfg.perPerson + leak + rnd(-0.3, 0.3));
}

interface AutoState { people: number; doorOpenMin: number; emptyMin: number; acOn: boolean }
const g = globalThis as unknown as { __ecoAuto?: Map<string, AutoState> };
const autoStates = (g.__ecoAuto ??= new Map());

/** Genera un payload según escenario. Cada tick auto equivale a 1 minuto simulado. */
export function buildPayload(room: Room, scenario: Scenario, now = new Date()): IngestPayload {
  const out = round1(outdoorTemp(now) + rnd(-0.5, 0.5));
  const base = { source: 'simulation' as const, room_id: room.id, device_id: `sim-${room.id}`, ts: now.toISOString() };
  const humidity = Math.round(rnd(45, 70));

  switch (scenario) {
    case 'door_open': {
      const people = Math.round(room.capacity * 0.3);
      const doorMin = 7;
      return { ...base, temp_out: Math.max(out, 34), temp_in: indoorTemp({ profile: room.profile, out, people, ac: true, doorMin }), humidity, presence: true, people, door_open: true, door_open_minutes: doorMin, empty_minutes: 0, ac_on: true };
    }
    case 'empty_ac':
      return { ...base, temp_out: out, temp_in: indoorTemp({ profile: room.profile, out, people: 0, ac: true, doorMin: 0 }), humidity, presence: false, people: 0, door_open: false, door_open_minutes: 0, empty_minutes: 25, ac_on: true };
    case 'high_load': {
      const people = Math.round(room.capacity * 0.95);
      const hot = Math.max(out, 38);
      return { ...base, temp_out: round1(hot + 3), temp_in: round1(Math.max(28.5, indoorTemp({ profile: room.profile, out, people, ac: true, doorMin: 0 }) + 3)), humidity, presence: true, people, door_open: false, door_open_minutes: 0, empty_minutes: 0, ac_on: true };
    }
    case 'ttn_event': {
      const people = Math.round(room.capacity * rnd(0.2, 0.6));
      return {
        ...base, source: 'ttn', device_id: `sensecap-${room.id}`, gateway_id: 'eui-b827ebfffe-unistmo',
        temp_out: out, temp_in: indoorTemp({ profile: room.profile, out, people, ac: true, doorMin: 0 }), humidity,
        presence: true, people, door_open: false, door_open_minutes: 0, empty_minutes: 0, ac_on: true,
        rssi: Math.round(rnd(-112, -68)), snr: round1(rnd(-6, 11)),
      };
    }
    case 'normal': {
      const people = Math.round(room.capacity * rnd(0.4, 0.7));
      return { ...base, temp_out: out, temp_in: indoorTemp({ profile: room.profile, out, people, ac: true, doorMin: 0 }), humidity, presence: true, people, door_open: false, door_open_minutes: 0, empty_minutes: 0, ac_on: true };
    }
    case 'auto':
    default:
      return autoTick(room, out, humidity, base);
  }
}

function autoTick(room: Room, out: number, humidity: number, base: Pick<IngestPayload, 'source' | 'room_id' | 'device_id' | 'ts'>): IngestPayload {
  const s = autoStates.get(room.id) ?? { people: Math.round(room.capacity * 0.4), doorOpenMin: 0, emptyMin: 0, acOn: true };
  // Ocupación: deriva aleatoria; ocasionalmente se vacía
  if (Math.random() < 0.05) s.people = 0;
  else s.people = Math.max(0, Math.min(room.capacity, s.people + Math.round(rnd(-4, 5))));
  if (s.people === 0 && Math.random() < 0.15) s.people = Math.round(room.capacity * 0.3);
  // Puerta: se abre ocasionalmente y permanece varios ticks
  if (s.doorOpenMin > 0) s.doorOpenMin = Math.random() < 0.12 ? 0 : s.doorOpenMin + 1;
  else if (Math.random() < 0.06) s.doorOpenMin = 1;
  // A/C: se apaga tras mucho tiempo vacío (a veces se olvida encendido)
  s.emptyMin = s.people === 0 ? s.emptyMin + 1 : 0;
  if (s.people > 0) s.acOn = true;
  else if (s.emptyMin > 20 && Math.random() < 0.2) s.acOn = false;
  autoStates.set(room.id, s);
  return {
    ...base, temp_out: out,
    temp_in: indoorTemp({ profile: room.profile, out, people: s.people, ac: s.acOn, doorMin: s.doorOpenMin }),
    humidity, presence: s.people > 0, people: s.people, door_open: s.doorOpenMin > 0,
    door_open_minutes: s.doorOpenMin, empty_minutes: s.emptyMin, ac_on: s.acOn,
  };
}

/** Histórico de 24 h (cada 10 min) con horario de clases, para demo en modo sin BD. */
export function buildHistory(room: Room, hours = 24, stepMin = 10, end = new Date()): IngestPayload[] {
  const rows: IngestPayload[] = [];
  let emptyMin = 0;
  for (let t = end.getTime() - hours * 3600_000; t <= end.getTime() - stepMin * 60_000; t += stepMin * 60_000) {
    const d = new Date(t);
    const h = d.getHours();
    const inClass = h >= 7 && h < 20 && d.getDay() !== 0;
    const people = inClass ? Math.max(0, Math.round(room.capacity * (h % 2 === 0 ? 0.7 : 0.45) + rnd(-3, 3))) : 0;
    emptyMin = people === 0 ? emptyMin + stepMin : 0;
    const ac = people > 0 || emptyMin < 30 || (h >= 20 && h < 21);
    const doorMin = people > 0 && Math.random() < 0.04 ? Math.round(rnd(5, 12)) : 0;
    const out = round1(outdoorTemp(d) + rnd(-0.5, 0.5));
    rows.push({
      source: 'simulation', room_id: room.id, device_id: `sim-${room.id}`, ts: d.toISOString(),
      temp_out: out, temp_in: indoorTemp({ profile: room.profile, out, people, ac, doorMin }),
      humidity: Math.round(rnd(45, 70)), presence: people > 0, people, door_open: doorMin > 0,
      door_open_minutes: doorMin, empty_minutes: emptyMin, ac_on: ac,
    });
  }
  return rows;
}
