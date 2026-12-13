'use client';
import type { RoomOverview, RoomStatus } from '@/lib/overview';
import { Sparkline } from './ui';

const ST: Record<RoomStatus, { label: string; dot: string; text: string; color: string; ring: string }> = {
  ok: { label: 'En orden', dot: 'bg-eco', text: 'text-eco', color: '#34d399', ring: 'border-ink-700' },
  warning: { label: 'Aviso', dot: 'bg-heat', text: 'text-heat', color: '#fb923c', ring: 'border-heat/40' },
  critical: { label: 'Crítica', dot: 'bg-alarm', text: 'text-alarm', color: '#f87171', ring: 'border-alarm/50' },
  idle: { label: 'Sin datos', dot: 'bg-ink-400', text: 'text-ink-200', color: '#64748b', ring: 'border-ink-700' },
};

export default function RoomsGrid({ rooms, selected, onSelect }: { rooms: RoomOverview[]; selected?: string; onSelect: (id: string) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {rooms.map((o, i) => {
        const st = ST[o.status], r = o.latest, sel = o.room.id === selected;
        return (
          <button key={o.room.id} onClick={() => onSelect(o.room.id)} aria-pressed={sel}
            className={`card rise text-left ${sel ? '!border-eco/70 shadow-[0_0_0_1px_rgb(52_211_153/.35),0_18px_40px_-20px_rgb(52_211_153/.45)]' : st.ring}`}
            style={{ ['--d' as string]: `${i * 70}ms` }}>
            <div className="flex items-center justify-between">
              <div className="min-w-0"><div className="truncate font-semibold text-ink-50">{o.room.name}</div><div className="text-[11px] capitalize text-ink-200">{o.room.profile} · cap. {o.room.capacity}</div></div>
              <span className={`chip border-current/30 ${st.text}`}><span className={`relative h-1.5 w-1.5 rounded-full ${st.dot} ${o.status !== 'ok' && o.status !== 'idle' ? 'live-dot' : ''}`} />{st.label}</span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <div className="num text-3xl font-semibold leading-none text-ink-50">{r ? r.temp_in.toFixed(1) : '—'}<span className="text-base text-ink-200">°</span></div>
                <div className="mt-1 text-[11px] text-ink-200">{r ? `${r.people} pers. · puerta ${r.door_open ? 'abierta' : 'cerrada'} · A/C ${r.ac_on ? 'on' : 'off'}` : ''}</div>
              </div>
              <div className="w-24 shrink-0"><Sparkline data={o.spark} color={st.color} height={34} /></div>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[10.5px] text-ink-200"><span>Eficiencia 24 h</span><span className="num text-ink-100">{o.score}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full transition-[width] duration-1000" style={{ width: `${o.score}%`, background: `linear-gradient(90deg, ${st.color}, ${st.color}aa)` }} /></div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
