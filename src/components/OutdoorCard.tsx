'use client';
import type { Outdoor } from '@/lib/types';
import { Icon } from './Icons';
import { CountUp, timeAgo } from './ui';

/** Estación meteorológica global: una sola lectura exterior para todas las aulas. */
export default function OutdoorCard({ o, onConnect }: { o: Outdoor | null; onConnect: () => void }) {
  if (!o) return <div className="card skeleton h-full min-h-[168px]" />;
  const real = o.source === 'ttn';
  const pct = Math.min(100, Math.max(0, ((o.temp - 20) / 25) * 100)); // escala 20–45 °C
  const mood = o.temp >= 38 ? 'Calor extremo' : o.temp >= 33 ? 'Mucho calor' : o.temp >= 27 ? 'Cálido' : 'Templado';
  return (
    <section className="card rise flex h-full flex-col justify-between">
      <div className="flex items-start justify-between">
        <div><div className="eyebrow">Estación exterior</div><div className="mt-0.5 text-[11px] text-ink-200">Compartida por todas las aulas</div></div>
        <span className={`chip ${real ? 'border-eco/30 bg-eco/10 text-eco' : 'border-heat/30 bg-heat/10 text-heat'}`}><span className={`relative h-1.5 w-1.5 rounded-full ${real ? 'bg-eco live-dot' : 'bg-heat'}`} />{real ? 'Sensor real' : 'Simulado'}</span>
      </div>
      <div className="my-3 flex items-center gap-3">
        <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-heat/10 text-heat"><Icon name="sun" size={30} className="animate-[spin_24s_linear_infinite]" /></div>
        <div>
          <div className="text-4xl font-semibold leading-none text-ink-50"><CountUp value={o.temp} decimals={1} /><span className="text-xl text-ink-200">°C</span></div>
          <div className="mt-1 text-[12px] text-ink-200">{mood}{o.humidity != null ? ` · humedad ${o.humidity}%` : ''}</div>
        </div>
      </div>
      <div>
        <div className="relative h-1.5 rounded-full" style={{ background: 'linear-gradient(90deg,#38bdf8,#34d399 35%,#fbbf24 65%,#f87171)' }}>
          <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-900 bg-ink-50 shadow transition-[left] duration-1000" style={{ left: `${pct}%` }} />
        </div>
        <div className="num mt-1 flex justify-between text-[9.5px] text-ink-400"><span>20°</span><span>32°</span><span>45°</span></div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-ink-200">
          <span>{real ? `${o.device_id ?? 'sensor'} · ${timeAgo(o.ts)}` : 'Sin sensor exterior conectado'}</span>
          <button onClick={onConnect} className="flex items-center gap-1 font-medium text-eco hover:underline"><Icon name="plug" size={12} />Conectar</button>
        </div>
      </div>
    </section>
  );
}
