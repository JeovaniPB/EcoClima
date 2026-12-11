import type { AlertEvent, Room } from '@/lib/types';

const FILTERS = [['all', 'Todas'], ['alerts', 'Alertas'], ['simulation', 'Simulación'], ['ttn', 'TTN']] as const;
const SEV = { critical: 'bg-red-500/15 text-red-400', warning: 'bg-amber-500/15 text-amber-400', info: 'bg-sky-500/15 text-sky-400' };
const TYPE = { door_open: '🚪 Puerta', empty_ac: '❄️ Vacía + A/C', high_delta: '🔥 ΔT', info: 'ℹ️ Info' };
const NOTIFY = {
  sent: ['✔ Telegram vía n8n', 'text-emerald-400'], simulated: ['◐ n8n simulado', 'text-amber-400'],
  error: ['✖ Falló n8n', 'text-red-400'], none: ['— sin notificar', 'text-ink-400'],
} as const;

export default function EventFeed({ events, filter, setFilter, rooms }: { events: AlertEvent[]; filter: string; setFilter: (f: string) => void; rooms: Room[] }) {
  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-ink-50">📋 Eventos y alertas <span className="ml-1 text-xs font-normal text-ink-200">en vivo · {events.length}</span></h2>
        <div className="flex gap-1">{FILTERS.map(([id, l]) => <button key={id} onClick={() => setFilter(id)} className={`rounded-lg px-3 py-1 text-xs transition ${filter === id ? 'bg-eco text-white' : 'bg-ink-900 text-ink-200 hover:text-ink-50'}`}>{l}</button>)}</div>
      </div>
      <ul className="max-h-[420px] space-y-1.5 overflow-auto pr-1">
        {events.length === 0 && <li className="py-8 text-center text-sm text-ink-200">Sin eventos. Usa el panel de simulación para generar uno.</li>}
        {events.map((e) => {
          const [nt, nc] = NOTIFY[e.notify_status];
          return (
            <li key={e.id} className="flex animate-slide flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-ink-700 bg-ink-900/50 px-3 py-2 text-sm">
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${SEV[e.severity]}`}>{e.severity}</span>
              <span className="text-xs text-ink-200">{TYPE[e.type]}</span>
              <span className="min-w-0 flex-1 basis-64 text-ink-100">{e.message}</span>
              <span className="text-xs text-ink-200">{rooms.find((r) => r.id === e.room_id)?.name ?? e.room_id}</span>
              <span className={`rounded-md border border-ink-700 px-1.5 text-[11px] ${e.source === 'ttn' ? 'text-sky-400' : 'text-ink-200'}`}>{e.source === 'ttn' ? '📡 TTN' : '🧪 SIM'}</span>
              <span className={`text-xs ${nc}`} title={e.notify_detail ?? ''}>{nt}{e.notified_at ? ` · ${new Date(e.notified_at).toLocaleTimeString('es-MX')}` : ''}</span>
              <time className="text-xs tabular-nums text-ink-400">{new Date(e.ts).toLocaleTimeString('es-MX')}</time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
