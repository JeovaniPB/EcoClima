'use client';
import type { AlertEvent, Room } from '@/lib/types';
import { Icon, type IconName } from './Icons';
import { fmtTime } from './ui';

const FILTERS = [['all', 'Todo'], ['alerts', 'Alertas'], ['simulation', 'Simulación'], ['ttn', 'TTN']] as const;
const SEV = {
  critical: { bar: 'bg-alarm', text: 'text-alarm', bg: 'bg-alarm/10', label: 'Crítica' },
  warning: { bar: 'bg-heat', text: 'text-heat', bg: 'bg-heat/10', label: 'Aviso' },
  info: { bar: 'bg-cold', text: 'text-cold', bg: 'bg-cold/10', label: 'Info' },
} as const;
const TYPE: Record<AlertEvent['type'], { icon: IconName; label: string }> = {
  door_open: { icon: 'door', label: 'Puerta abierta' }, empty_ac: { icon: 'snow', label: 'Vacía con A/C' },
  high_delta: { icon: 'flame', label: 'Carga térmica' }, info: { icon: 'pulse', label: 'Lectura' },
};
const NOTIFY = {
  sent: ['Telegram', 'text-eco'], simulated: ['n8n simulado', 'text-heat'], error: ['Falló n8n', 'text-alarm'], none: ['', 'text-ink-400'],
} as const;

export default function EventFeed({ events, filter, setFilter, rooms, room }: { events: AlertEvent[]; filter: string; setFilter: (f: string) => void; rooms: Room[]; room?: string }) {
  const csv = (t: string) => `/api/export?type=${t}${room ? `&room=${room}` : ''}&hours=24`;
  return (
    <section className="card rise">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><div className="eyebrow">Bitácora</div><h2 className="mt-0.5 font-semibold text-ink-50">Eventos y alertas <span className="num ml-1 text-xs font-normal text-ink-200">{events.length}</span></h2></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-0.5 rounded-lg bg-ink-900/70 p-0.5">
            {FILTERS.map(([id, l]) => <button key={id} onClick={() => setFilter(id)} className={`rounded-md px-3 py-1 text-xs transition ${filter === id ? 'bg-eco font-semibold text-[#03130c]' : 'text-ink-200 hover:text-ink-50'}`}>{l}</button>)}
          </div>
          <a className="btn !px-2.5 !py-1.5 text-xs" href={csv('events')} download><Icon name="download" size={14} />Eventos</a>
          <a className="btn !px-2.5 !py-1.5 text-xs" href={csv('readings')} download><Icon name="download" size={14} />Lecturas</a>
        </div>
      </div>
      <ul className="max-h-[440px] space-y-1.5 overflow-auto pr-1">
        {events.length === 0 && <li className="grid place-items-center py-12 text-sm text-ink-200"><Icon name="radar" size={28} className="mb-2 text-ink-400" />Sin eventos. Provoca un escenario desde el centro de control.</li>}
        {events.map((e) => {
          const sv = SEV[e.severity], tp = TYPE[e.type], [nt, nc] = NOTIFY[e.notify_status];
          return (
            <li key={e.id} className="group relative flex animate-slide items-center gap-3 overflow-hidden rounded-xl border border-ink-700 bg-ink-900/40 py-2 pl-4 pr-3 text-sm transition hover:border-ink-500 hover:bg-ink-900/70">
              <span className={`absolute inset-y-0 left-0 w-1 ${sv.bar}`} />
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${sv.bg} ${sv.text}`}><Icon name={tp.icon} size={16} /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-ink-100">{e.message}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-ink-200">
                  <span className={sv.text}>{sv.label}</span><span>{tp.label}</span>
                  <span>{rooms.find((r) => r.id === e.room_id)?.name ?? e.room_id}</span>
                  <span className="rounded border border-ink-700 px-1 text-[10px] uppercase tracking-wider">{e.source === 'ttn' ? 'ttn' : 'sim'}</span>
                  {nt && <span className={`flex items-center gap-1 ${nc}`} title={e.notify_detail ?? ''}><Icon name="send" size={11} />{nt}</span>}
                </div>
              </div>
              <time className="num shrink-0 text-xs text-ink-400">{fmtTime(e.ts)}</time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
