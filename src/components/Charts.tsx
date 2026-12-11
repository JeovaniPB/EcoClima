'use client';
import { useMemo } from 'react';
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryData } from '@/lib/client';
import type { AlertEvent } from '@/lib/types';

const tip = { background: 'rgb(var(--c-800))', border: '1px solid rgb(var(--c-700))', borderRadius: 12, fontSize: 12, color: 'rgb(var(--c-50))' };
const axis = { fontSize: 11, fill: 'rgb(var(--c-200))' };
const grid = 'rgb(var(--c-700))';
const hm = (t: number) => new Date(t).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

function Box({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return <div className="card"><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-ink-50">{title}</h3>{right}</div><div className="h-56">{children}</div></div>;
}

export default function Charts({ tele, events, hours, setHours }: { tele: TelemetryData | null; events: AlertEvent[]; hours: number; setHours: (h: number) => void }) {
  const data = useMemo(() => (tele?.series ?? []).map((r) => ({ t: Date.parse(r.ts), in: r.temp_in, out: r.temp_out, delta: +(r.temp_out - r.temp_in).toFixed(1), people: r.people, presence: r.presence ? 1 : 0, waste: r.waste_kw })), [tele]);
  const hourly = useMemo(() => {
    const since = Date.now() - hours * 3600_000, bucket = hours <= 6 ? 30 * 60_000 : 3600_000;
    const m = new Map<number, { t: number; door_open: number; empty_ac: number; high_delta: number }>();
    for (let t = Math.floor(since / bucket) * bucket; t <= Date.now(); t += bucket) m.set(t, { t, door_open: 0, empty_ac: 0, high_delta: 0 });
    for (const e of events) if (e.type !== 'info' && e.room_id === tele?.room) { const b = m.get(Math.floor(Date.parse(e.ts) / bucket) * bucket); if (b) b[e.type]++; }
    return [...m.values()];
  }, [events, hours, tele?.room]);

  const range = (
    <div className="flex gap-1">{[1, 6, 24].map((h) => <button key={h} onClick={() => setHours(h)} className={`rounded-lg px-2 py-0.5 text-xs ${hours === h ? 'bg-eco text-white' : 'bg-ink-900 text-ink-200 hover:text-ink-50'}`}>{h} h</button>)}</div>
  );
  const x = <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={hm} tick={axis} stroke={grid} minTickGap={40} />;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <Box title="Temperatura interior vs. exterior" right={range}>
          <ResponsiveContainer><ComposedChart data={data}>
            <defs><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={.35} /><stop offset="100%" stopColor="#a78bfa" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />{x}
            <YAxis tick={axis} stroke={grid} unit="°" width={40} domain={['auto', 'auto']} />
            <Tooltip contentStyle={tip} labelFormatter={(v) => hm(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area name="ΔT" dataKey="delta" stroke="#a78bfa" fill="url(#gd)" strokeWidth={1} dot={false} isAnimationActive={false} />
            <Line name="Interior" dataKey="in" stroke="#38bdf8" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line name="Exterior" dataKey="out" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart></ResponsiveContainer>
        </Box>
      </div>
      <Box title="Actividad de ocupación">
        <ResponsiveContainer><ComposedChart data={data}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />{x}
          <YAxis tick={axis} stroke={grid} width={32} allowDecimals={false} />
          <Tooltip contentStyle={tip} labelFormatter={(v) => hm(Number(v))} />
          <Area name="Personas (ultrasónicos)" dataKey="people" type="stepAfter" stroke="#34d399" fill="#34d399" fillOpacity={0.2} dot={false} isAnimationActive={false} />
          <Line name="Desperdicio kW" dataKey="waste" type="stepAfter" stroke="#f87171" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart></ResponsiveContainer>
      </Box>
      <Box title="Historial de alertas por tipo">
        <ResponsiveContainer><BarChart data={hourly}>
          <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="t" tickFormatter={hm} tick={axis} stroke={grid} minTickGap={30} />
          <YAxis tick={axis} stroke={grid} width={28} allowDecimals={false} />
          <Tooltip contentStyle={tip} labelFormatter={(v) => hm(Number(v))} cursor={{ fill: 'rgb(var(--c-700) / .4)' }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar name="Puerta abierta" dataKey="door_open" stackId="a" fill="#f59e0b" />
          <Bar name="Aula vacía + A/C" dataKey="empty_ac" stackId="a" fill="#f87171" />
          <Bar name="ΔT crítico" dataKey="high_delta" stackId="a" fill="#a78bfa" radius={[4, 4, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </Box>
    </div>
  );
}
