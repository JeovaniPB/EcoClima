'use client';
import { useMemo } from 'react';
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryData } from '@/lib/client';
import type { RoomOverview } from '@/lib/overview';
import type { AlertEvent } from '@/lib/types';

const axis = { fontSize: 10.5, fill: 'rgb(var(--c-200))' };
const grid = 'rgb(var(--c-700))';
const hm = (t: number) => new Date(t).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });

type TipProps = { active?: boolean; payload?: { name: string; value: number; color: string; unit?: string }[]; label?: number };
function Tip({ active, payload, label }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-800/95 px-3 py-2 text-xs shadow-2xl backdrop-blur">
      <div className="num mb-1 text-ink-200">{hm(Number(label))}</div>
      {payload.map((p) => <div key={p.name} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} /><span className="text-ink-200">{p.name}</span><b className="num ml-auto pl-4 text-ink-50">{p.value}{p.unit ?? ''}</b></div>)}
    </div>
  );
}

function Box({ title, sub, children, right, h = 'h-60' }: { title: string; sub?: string; children: React.ReactNode; right?: React.ReactNode; h?: string }) {
  return (
    <div className="card rise">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div><h3 className="text-sm font-semibold text-ink-50">{title}</h3>{sub && <p className="text-[11px] text-ink-200">{sub}</p>}</div>{right}
      </div>
      <div className={h}>{children}</div>
    </div>
  );
}

export default function Charts({ tele, events, hours, setHours, current }: { tele: TelemetryData | null; events: AlertEvent[]; hours: number; setHours: (h: number) => void; current?: RoomOverview }) {
  const data = useMemo(() => (tele?.series ?? []).map((r) => ({ t: Date.parse(r.ts), in: r.temp_in, out: r.temp_out, delta: +(r.temp_out - r.temp_in).toFixed(1), people: r.people, waste: r.waste_kw })), [tele]);
  const buckets = useMemo(() => {
    const since = Date.now() - hours * 3600_000, bucket = hours <= 6 ? 30 * 60_000 : 3600_000;
    const m = new Map<number, { t: number; door_open: number; empty_ac: number; high_delta: number }>();
    for (let t = Math.floor(since / bucket) * bucket; t <= Date.now(); t += bucket) m.set(t, { t, door_open: 0, empty_ac: 0, high_delta: 0 });
    for (const e of events) if (e.type !== 'info' && e.room_id === tele?.room) { const b = m.get(Math.floor(Date.parse(e.ts) / bucket) * bucket); if (b) b[e.type]++; }
    return [...m.values()];
  }, [events, hours, tele?.room]);

  const range = (
    <div className="flex gap-0.5 rounded-lg bg-ink-900/70 p-0.5">{[1, 6, 24].map((h) => <button key={h} onClick={() => setHours(h)} className={`num rounded-md px-2.5 py-1 text-[11px] transition ${hours === h ? 'bg-eco text-[#03130c] font-semibold' : 'text-ink-200 hover:text-ink-50'}`}>{h}h</button>)}</div>
  );
  const x = <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={hm} tick={axis} stroke={grid} tickLine={false} minTickGap={48} />;
  const heat = current?.waste_by_hour ?? [];
  const maxHeat = Math.max(0.01, ...heat);

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <Box title="Temperatura interior vs. exterior" sub="Banda verde = confort (22–26 °C). El área violeta es el ΔT que el A/C debe vencer." right={range} h="h-64">
          <ResponsiveContainer><ComposedChart data={data} margin={{ left: -8, right: 6, top: 6 }}>
            <defs>
              <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a78bfa" stopOpacity={.4} /><stop offset="1" stopColor="#a78bfa" stopOpacity={0} /></linearGradient>
              <linearGradient id="gi" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#38bdf8" /></linearGradient>
              <linearGradient id="go" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fbbf24" /><stop offset="1" stopColor="#fb923c" /></linearGradient>
            </defs>
            <CartesianGrid stroke={grid} strokeDasharray="2 6" vertical={false} />{x}
            <YAxis tick={axis} stroke="none" unit="°" width={44} domain={['auto', 'auto']} />
            <ReferenceArea y1={22} y2={26} fill="#34d399" fillOpacity={0.07} />
            <Tooltip content={<Tip />} cursor={{ stroke: 'rgb(var(--c-500))', strokeDasharray: '3 3' }} />
            <Area name="ΔT" unit="°" dataKey="delta" stroke="#a78bfa" strokeWidth={1} fill="url(#gd)" dot={false} isAnimationActive={false} />
            <Line name="Interior" unit="°" dataKey="in" stroke="url(#gi)" strokeWidth={2.4} dot={false} isAnimationActive={false} />
            <Line name="Exterior" unit="°" dataKey="out" stroke="url(#go)" strokeWidth={2.4} dot={false} isAnimationActive={false} />
          </ComposedChart></ResponsiveContainer>
        </Box>
      </div>

      <Box title="Ocupación y pérdida" sub="Personas detectadas y kW desperdiciados">
        <ResponsiveContainer><ComposedChart data={data} margin={{ left: -14, right: 6, top: 6 }}>
          <defs><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#34d399" stopOpacity={.4} /><stop offset="1" stopColor="#34d399" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke={grid} strokeDasharray="2 6" vertical={false} />{x}
          <YAxis tick={axis} stroke="none" width={36} allowDecimals={false} />
          <Tooltip content={<Tip />} cursor={{ stroke: 'rgb(var(--c-500))', strokeDasharray: '3 3' }} />
          <Area name="Personas" dataKey="people" type="stepAfter" stroke="#34d399" strokeWidth={1.6} fill="url(#gp)" dot={false} isAnimationActive={false} />
          <Line name="Pérdida" unit=" kW" dataKey="waste" type="stepAfter" stroke="#f87171" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart></ResponsiveContainer>
      </Box>

      <Box title="Alertas por tipo" sub="Agrupadas por franja de tiempo">
        <ResponsiveContainer><BarChart data={buckets} margin={{ left: -18, right: 6, top: 6 }} barCategoryGap="22%">
          <CartesianGrid stroke={grid} strokeDasharray="2 6" vertical={false} />
          <XAxis dataKey="t" tickFormatter={hm} tick={axis} stroke={grid} tickLine={false} minTickGap={36} />
          <YAxis tick={axis} stroke="none" width={34} allowDecimals={false} />
          <Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--c-700) / .35)' }} />
          <Bar name="Puerta abierta" dataKey="door_open" stackId="a" fill="#fb923c" />
          <Bar name="Vacía con A/C" dataKey="empty_ac" stackId="a" fill="#f87171" />
          <Bar name="ΔT crítico" dataKey="high_delta" stackId="a" fill="#a78bfa" radius={[5, 5, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </Box>

      <div className="lg:col-span-2">
        <div className="card rise">
          <div className="mb-3 flex items-end justify-between">
            <div><h3 className="text-sm font-semibold text-ink-50">Mapa de calor del desperdicio · 24 h</h3><p className="text-[11px] text-ink-200">Cada celda es una hora. Más intenso = más energía perdida.</p></div>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-200">menos<span className="h-2 w-16 rounded-full" style={{ background: 'linear-gradient(90deg, rgb(var(--c-700)), #fb923c, #f87171)' }} />más</div>
          </div>
          <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-24" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
            {heat.map((v, i) => {
              const a = v / maxHeat, hr = new Date(Date.now() - (23 - i) * 3600_000).getHours();
              return (
                <div key={i} className="group relative">
                  <div className="aspect-[1/1.25] rounded-md transition-transform duration-200 hover:scale-110" style={{ background: v <= 0 ? 'rgb(var(--c-700) / .6)' : `rgb(${Math.round(251 - a * 3)} ${Math.round(146 - a * 34)} ${Math.round(60 + a * 52)} / ${0.28 + a * 0.72})` }} />
                  <div className="num mt-1 text-center text-[9px] text-ink-400">{String(hr).padStart(2, '0')}</div>
                  <div className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-ink-700 bg-ink-800 px-1.5 py-0.5 text-[10px] opacity-0 shadow-lg transition group-hover:opacity-100">{v.toFixed(2)} kWh</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
