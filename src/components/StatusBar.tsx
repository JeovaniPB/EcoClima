import type { HealthReport } from '@/lib/types';
import { Icon, type IconName } from './Icons';
import { timeAgo } from './ui';

type St = 'ok' | 'warn' | 'bad';
const C: Record<St, string> = { ok: 'bg-eco', warn: 'bg-heat', bad: 'bg-alarm' };

export default function StatusBar({ health }: { health: HealthReport | null }) {
  const s = health?.services;
  const items: { name: string; icon: IconName; st: St; text: string; title?: string }[] = [
    { name: 'Simulador', icon: 'pulse', st: s?.simulator.mode === 'auto' ? 'ok' : 'warn', text: s ? (s.simulator.mode === 'auto' ? `Automático · cada ${s.simulator.interval_s} s` : 'En espera (TTN live)') : '…' },
    { name: 'LoRaWAN / TTN', icon: 'wifi', st: s?.ttn.ready ? 'ok' : 'bad', text: s ? `Endpoint listo · ${s.ttn.last_uplink ? timeAgo(s.ttn.last_uplink) : 'sin uplinks'}${s.ttn.auth ? ' · protegido' : ''}` : '…' },
    { name: 'PostgreSQL', icon: 'table', st: s?.postgres.state === 'connected' ? 'ok' : 'warn', text: s ? (s.postgres.state === 'connected' ? 'Conectado' : 'Modo memoria (demo)') : '…', title: s?.postgres.detail },
    { name: 'n8n · Telegram', icon: 'send', st: !s?.n8n.configured ? 'warn' : s.n8n.last_status === 'error' ? 'bad' : 'ok', text: s ? (s.n8n.configured ? (s.n8n.last_status === 'error' ? 'Último envío falló' : s.n8n.last_at ? `Último envío ${timeAgo(s.n8n.last_at)}` : 'Webhook configurado') : 'Sin URL (envío simulado)') : '…', title: s?.n8n.url ?? undefined },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map((i, k) => (
        <div key={i.name} title={i.title} className="card rise flex items-center gap-3 !p-2.5" style={{ ['--d' as string]: `${k * 50}ms` }}>
          <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-900/70 text-ink-100"><Icon name={i.icon} size={16} /><span className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-ink-800 ${C[i.st]} ${i.st === 'ok' ? 'live-dot' : ''}`} /></span>
          <div className="min-w-0"><div className="text-xs font-semibold text-ink-50">{i.name}</div><div className="truncate text-[11px] text-ink-200">{i.text}</div></div>
        </div>
      ))}
    </div>
  );
}
