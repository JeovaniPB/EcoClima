'use client';
import type { RoomOverview } from '@/lib/overview';
import type { Settings } from '@/lib/types';
import { Icon, type IconName } from './Icons';
import { CountUp, Ring, Sparkline } from './ui';

function Stat({ icon, label, children, sub, spark, color, d }: { icon: IconName; label: string; children: React.ReactNode; sub: React.ReactNode; spark?: number[]; color: string; d: number }) {
  return (
    <div className="card rise flex flex-col justify-between" style={{ ['--d' as string]: `${d}ms` }}>
      <div className="flex items-center justify-between"><span className="eyebrow">{label}</span><Icon name={icon} size={16} className="text-ink-400" /></div>
      <div className="mt-2 text-[28px] font-semibold leading-none text-ink-50">{children}</div>
      <div className="mt-1.5 text-[11.5px] text-ink-200">{sub}</div>
      {spark && <div className="mt-2 -mb-1"><Sparkline data={spark} color={color} height={30} /></div>}
    </div>
  );
}

export default function Hero({ rooms, alerts24h, settings, current }: { rooms: RoomOverview[]; alerts24h: number; settings: Settings | null; current?: RoomOverview }) {
  if (!rooms.length || !settings) return <div className="grid gap-3 lg:grid-cols-[300px_1fr]"><div className="card skeleton h-48" /><div className="card skeleton h-48" /></div>;
  const waste = rooms.reduce((t, r) => t + r.summary.waste_mxn, 0);
  const saved = rooms.reduce((t, r) => t + r.summary.saved_mxn, 0);
  const wasteKwh = rooms.reduce((t, r) => t + r.summary.waste_kwh, 0);
  const avg = Math.round(rooms.reduce((t, r) => t + r.score, 0) / rooms.length);
  const crit = rooms.filter((r) => r.status === 'critical').length;
  const warn = rooms.filter((r) => r.status === 'warning').length;
  const month = waste * 30;
  const grade = avg >= 90 ? 'Excelente' : avg >= 75 ? 'Buena' : avg >= 55 ? 'Mejorable' : 'Deficiente';
  const from = avg >= 75 ? '#34d399' : avg >= 55 ? '#fbbf24' : '#f87171';
  const to = avg >= 75 ? '#a3e635' : avg >= 55 ? '#fb923c' : '#fb7185';

  return (
    <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
      <div className="card rise flex items-center gap-4">
        <Ring value={avg} size={132} stroke={10} from={from} to={to}>
          <div><div className="text-[34px] font-semibold leading-none text-ink-50"><CountUp value={avg} /><span className="text-base text-ink-200">%</span></div><div className="eyebrow mt-1 !text-[9px]">eficiencia</div></div>
        </Ring>
        <div className="min-w-0">
          <div className="eyebrow">{rooms.length === 1 ? rooms[0].room.name : `${rooms.length} aulas`} · 24 h</div>
          <div className="mt-1 text-xl font-semibold text-ink-50">{grade}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
            <span className="chip border-eco/30 bg-eco/10 text-eco">{rooms.length - crit - warn} en orden</span>
            {warn > 0 && <span className="chip border-heat/30 bg-heat/10 text-heat">{warn} en aviso</span>}
            {crit > 0 && <span className="chip border-alarm/30 bg-alarm/10 text-alarm">{crit} crítica{crit > 1 ? 's' : ''}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat d={60} icon="bolt" label="Desperdicio" color="#f87171" spark={current?.waste_by_hour} sub={<><span className="num">{wasteKwh.toFixed(1)}</span> kWh · ≈ <b className="num text-heat">${month.toFixed(0)}</b> al mes</>}>
          <span className={waste > 0 ? 'text-alarm' : 'text-eco'}><CountUp value={waste} decimals={2} prefix="$" /></span>
        </Stat>
        <Stat d={120} icon="leaf" label="Ahorro" color="#34d399" sub={<>A/C apagado en salas vacías · balance <b className={`num ${saved - waste >= 0 ? 'text-eco' : 'text-alarm'}`}>{saved - waste >= 0 ? '+' : '−'}${Math.abs(saved - waste).toFixed(2)}</b></>}>
          <span className="text-eco"><CountUp value={saved} decimals={2} prefix="$" /></span>
        </Stat>
        <Stat d={180} icon="bell" label="Alertas 24 h" color="#fb923c" sub={<>{current?.summary.active_alerts ?? 0} activa(s) en esta sala (15 min)</>}>
          <CountUp value={alerts24h} />
        </Stat>
        <Stat d={240} icon="thermo" label="Sala seleccionada" color="#38bdf8" spark={current?.spark} sub={<>{current?.room.name} · ΔT <b className="num">{current?.latest ? (current.latest.temp_out - current.latest.temp_in).toFixed(1) : '—'}°</b></>}>
          <CountUp value={current?.latest?.temp_in ?? 0} decimals={1} suffix="°" />
        </Stat>
      </div>
    </div>
  );
}
