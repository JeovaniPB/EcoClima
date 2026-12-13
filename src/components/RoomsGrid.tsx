'use client';
import { useState } from 'react';
import type { RoomOverview, RoomStatus } from '@/lib/overview';
import type { Room } from '@/lib/types';
import { Icon } from './Icons';
import { Sparkline } from './ui';

const ST: Record<RoomStatus, { label: string; dot: string; text: string; color: string; ring: string }> = {
  ok: { label: 'En orden', dot: 'bg-eco', text: 'text-eco', color: '#34d399', ring: 'border-ink-700' },
  warning: { label: 'Aviso', dot: 'bg-heat', text: 'text-heat', color: '#fb923c', ring: 'border-heat/40' },
  critical: { label: 'Crítica', dot: 'bg-alarm', text: 'text-alarm', color: '#f87171', ring: 'border-alarm/50' },
  idle: { label: 'Sin datos', dot: 'bg-ink-400', text: 'text-ink-200', color: '#64748b', ring: 'border-ink-700' },
};

interface Props { rooms: RoomOverview[]; selected?: string; onSelect: (id: string) => void; onAdd: () => void; onConnect: (r: Room) => void; onDelete: (id: string) => Promise<void> | void }

export default function RoomsGrid({ rooms, selected, onSelect, onAdd, onConnect, onDelete }: Props) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const canDelete = rooms.length > 1;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rooms.map((o, i) => {
        const st = ST[o.status], r = o.latest, sel = o.room.id === selected, asking = confirm === o.room.id;
        return (
          <div key={o.room.id} role="button" tabIndex={0} aria-pressed={sel} onClick={() => onSelect(o.room.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(o.room.id))}
            className={`card rise group cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-eco/60 ${sel ? '!border-eco/70 shadow-[0_0_0_1px_rgb(52_211_153/.35),0_18px_40px_-20px_rgb(52_211_153/.45)]' : st.ring}`}
            style={{ ['--d' as string]: `${i * 70}ms` }}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><div className="truncate font-semibold text-ink-50">{o.room.name}</div><div className="text-[11px] capitalize text-ink-200">{o.room.profile} · cap. {o.room.capacity}</div></div>
              <div className="flex shrink-0 items-center gap-1">
                <span className={`chip border-current/30 ${st.text}`}><span className={`relative h-1.5 w-1.5 rounded-full ${st.dot} ${o.status !== 'ok' && o.status !== 'idle' ? 'live-dot' : ''}`} />{st.label}</span>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <div className="num text-3xl font-semibold leading-none text-ink-50">{r ? r.temp_in.toFixed(1) : '—'}<span className="text-base text-ink-200">°</span></div>
                <div className="mt-1 text-[11px] text-ink-200">{r ? `${r.people} pers. · puerta ${r.door_open ? 'abierta' : 'cerrada'} · A/C ${r.ac_on ? 'on' : 'off'}` : 'Esperando primera lectura…'}</div>
              </div>
              <div className="w-24 shrink-0"><Sparkline data={o.spark} color={st.color} height={34} /></div>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[10.5px] text-ink-200"><span>Eficiencia 24 h</span><span className="num text-ink-100">{o.score}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full transition-[width] duration-1000" style={{ width: `${o.score}%`, background: `linear-gradient(90deg, ${st.color}, ${st.color}aa)` }} /></div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-ink-700/70 pt-2.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              {asking ? (
                <>
                  <span className="animate-slide text-[12px] text-alarm">¿Eliminar con todo su historial?</span>
                  <span className="flex gap-1.5">
                    <button className="btn !px-2.5 !py-1 text-xs" onClick={() => setConfirm(null)}>No</button>
                    <button className="btn !border-alarm/50 !bg-alarm/15 !px-2.5 !py-1 text-xs !text-alarm" onClick={async () => { await onDelete(o.room.id); setConfirm(null); }}>Sí, eliminar</button>
                  </span>
                </>
              ) : (
                <>
                  <button className="flex items-center gap-1.5 text-[12px] text-ink-200 transition hover:text-eco" onClick={() => onConnect(o.room)}><Icon name="plug" size={13} />Conectar sensor</button>
                  {canDelete && <button className="flex items-center gap-1 text-[12px] text-ink-400 transition hover:text-alarm" onClick={() => setConfirm(o.room.id)} aria-label={`Eliminar ${o.room.name}`}><Icon name="trash" size={13} />Eliminar</button>}
                </>
              )}
            </div>
          </div>
        );
      })}

      <button onClick={onAdd} className="card rise group grid min-h-[190px] place-items-center border-dashed text-ink-200 hover:!border-eco/60 hover:text-eco" style={{ ['--d' as string]: `${rooms.length * 70}ms` }}>
        <span className="flex flex-col items-center gap-2">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-current transition duration-300 group-hover:rotate-90 group-hover:scale-110"><Icon name="plus" size={20} /></span>
          <span className="text-sm font-medium">Agregar aula</span>
          <span className="text-[11px] text-ink-400">Aula, laboratorio o auditorio</span>
        </span>
      </button>
    </div>
  );
}
