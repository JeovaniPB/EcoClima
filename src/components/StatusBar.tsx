import type { HealthReport } from '@/lib/types';

const ago = (iso: string | null) => (iso ? `${Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000))} s atrás` : 'sin datos');

export default function StatusBar({ health }: { health: HealthReport | null }) {
  const s = health?.services;
  const items = [
    { name: 'Simulador', ok: s?.simulator.mode === 'auto', warn: s?.simulator.mode === 'ttn_live', text: s ? (s.simulator.mode === 'auto' ? `Automático · ${s.simulator.interval_s}s` : 'En espera (TTN Live)') : '…' },
    { name: 'Endpoint TTN', ok: !!s?.ttn.ready, warn: false, text: s ? `Listo · último uplink ${s.ttn.last_uplink ? ago(s.ttn.last_uplink) : 'ninguno'}${s.ttn.auth ? ' · 🔒' : ''}` : '…' },
    { name: 'PostgreSQL', ok: s?.postgres.state === 'connected', warn: s?.postgres.state !== 'connected', text: s ? (s.postgres.state === 'connected' ? 'Conectado' : 'Modo memoria (demo)') : '…', title: s?.postgres.detail },
    { name: 'n8n / Telegram', ok: s?.n8n.configured && s.n8n.last_status !== 'error', warn: !s?.n8n.configured, text: s ? (s.n8n.configured ? `Webhook configurado${s.n8n.last_status === 'error' ? ' · último envío falló' : ''}` : 'Sin URL (envío simulado)') : '…', title: s?.n8n.url ?? undefined },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.name} title={i.title} className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-800/60 px-3 py-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${i.ok ? 'bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400/70 animate-pulse' : i.warn ? 'bg-amber-400' : 'bg-red-500'}`} />
          <div className="min-w-0"><div className="text-xs font-semibold text-ink-50">{i.name}</div><div className="truncate text-[11px] text-ink-200">{i.text}</div></div>
        </div>
      ))}
    </div>
  );
}
