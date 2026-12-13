'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import type { Scenario, Settings } from '@/lib/types';
import { Icon, type IconName } from './Icons';

const SCENARIOS: { id: Scenario; label: string; icon: IconName; hint: string; tone: string }[] = [
  { id: 'door_open', label: 'Puerta abierta', icon: 'door', hint: 'fuga térmica', tone: 'text-heat' },
  { id: 'empty_ac', label: 'Aula vacía con A/C', icon: 'snow', hint: 'desperdicio', tone: 'text-alarm' },
  { id: 'high_load', label: 'Alta carga térmica', icon: 'flame', hint: 'ΔT crítico', tone: 'text-alarm' },
  { id: 'normal', label: 'Condición normal', icon: 'check', hint: 'eficiente', tone: 'text-eco' },
  { id: 'ttn_event', label: 'Uplink tipo TTN', icon: 'signal', hint: 'RSSI + SNR', tone: 'text-cold' },
];

/** Burbuja con el HTML exacto que recibe Telegram (el servidor ya escapa el contenido dinámico). */
export function TgBubble({ html }: { html: string }) {
  return (
    <div className="ml-auto max-w-full rounded-2xl rounded-br-md border border-sky-400/20 bg-[#1b3a52]/60 px-3 py-2 text-[12.5px] text-slate-100 shadow-lg">
      <div className="tg-bubble" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="mt-1 text-right text-[10px] text-sky-200/60">EcoClima Bot · vista previa</div>
    </div>
  );
}

type Result = { status: string; http_status?: number | null; detail: string; html: string };

export default function SimPanel({ settings, roomId, onSettings, refresh }: { settings: Settings | null; roomId: string | null; onSettings: (p: Partial<Settings>) => void; refresh: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<{ ok: boolean; text: string } | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  if (!settings) return <div className="card skeleton h-96" />;
  const auto = settings.sim_mode === 'auto';

  const trigger = async (s: Scenario) => {
    setBusy(s);
    const r = await api('/api/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario: s, room_id: roomId }) });
    setLog(r.ok ? { ok: true, text: r.alerts?.length ? `${r.alerts.length} evento(s): ${r.alerts.map((a: { type: string }) => a.type).join(', ')}` : 'Lectura registrada sin alertas' } : { ok: false, text: r.error });
    setBusy(null); refresh();
  };
  const send = async (kind: 'test' | 'summary') => {
    setBusy(kind);
    const r = await api(kind === 'test' ? '/api/alerts/test' : '/api/alerts/summary', { method: 'POST' });
    setRes({ status: r.status ?? 'error', http_status: r.http_status, detail: r.detail ?? r.error ?? 'Sin respuesta', html: kind === 'test' ? r.sent_payload?.telegram_text ?? '' : r.preview ?? '' });
    setBusy(null); refresh();
  };

  const tone = res?.status === 'sent' ? 'text-eco' : res?.status === 'simulated' ? 'text-heat' : 'text-alarm';

  return (
    <section className="card rise space-y-4" style={{ ['--d' as string]: '60ms' }}>
      <div className="flex items-center justify-between">
        <div><div className="eyebrow">Centro de control</div><h2 className="mt-0.5 font-semibold text-ink-50">Simulación y Telegram</h2></div>
        <span className={`chip ${auto ? 'border-eco/30 bg-eco/10 text-eco' : 'border-heat/30 bg-heat/10 text-heat'}`}><Icon name={auto ? 'play' : 'pause'} size={11} />{auto ? 'Auto' : 'TTN live'}</span>
      </div>

      <div className="relative grid grid-cols-2 rounded-xl bg-ink-900/70 p-1">
        <span className="absolute inset-y-1 w-[calc(50%-4px)] rounded-lg bg-eco shadow transition-transform duration-300 ease-out" style={{ transform: auto ? 'translateX(0)' : 'translateX(100%)' }} />
        {(['auto', 'ttn_live'] as const).map((m) => (
          <button key={m} onClick={() => onSettings({ sim_mode: m })} className={`relative z-10 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors ${settings.sim_mode === m ? 'text-[#03130c]' : 'text-ink-200 hover:text-ink-50'}`}>
            {m === 'auto' ? 'Automática' : 'Espera / TTN'}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-2 gap-2 transition ${auto ? '' : 'pointer-events-none opacity-40'}`}>
        <label className="text-[11px] text-ink-200">Intervalo
          <select className="input mt-1" value={settings.sim_interval_s} onChange={(e) => onSettings({ sim_interval_s: +e.target.value })}>{[2, 5, 10, 30, 60].map((n) => <option key={n} value={n}>{n} s</option>)}</select>
        </label>
        <label className="text-[11px] text-ink-200">Perfil de sala
          <select className="input mt-1" value={settings.sim_profile} onChange={(e) => onSettings({ sim_profile: e.target.value as Settings['sim_profile'] })}>
            <option value="aula">Aula estándar</option><option value="laboratorio">Laboratorio</option><option value="auditorio">Auditorio</option>
          </select>
        </label>
      </div>
      {!auto && <p className="text-[11px] text-heat">En espera: solo se registran uplinks en <code>/api/telemetry/ingest</code> y los escenarios manuales.</p>}

      <div>
        <div className="eyebrow mb-2">Provocar un escenario</div>
        <div className="grid gap-1.5">
          {SCENARIOS.map((s) => (
            <button key={s.id} disabled={!!busy} onClick={() => trigger(s.id)} className="btn group !justify-between !py-2.5">
              <span className="flex items-center gap-2.5"><span className={`grid h-7 w-7 place-items-center rounded-lg bg-ink-900/80 transition group-hover:scale-110 ${s.tone}`}><Icon name={s.icon} size={15} /></span>{s.label}</span>
              <span className="text-[11px] text-ink-200">{busy === s.id ? 'enviando…' : s.hint}</span>
            </button>
          ))}
        </div>
        {log && <div key={log.text} className={`mt-2 animate-slide rounded-lg px-3 py-2 text-xs ${log.ok ? 'bg-eco/10 text-eco' : 'bg-alarm/10 text-alarm'}`}>{log.text}</div>}
      </div>

      <div className="space-y-2 border-t border-ink-700 pt-3">
        <div className="eyebrow">Telegram vía n8n</div>
        <div className="grid grid-cols-2 gap-2">
          <button disabled={!!busy} onClick={() => send('test')} className="btn btn-primary"><Icon name="send" size={15} />{busy === 'test' ? 'Enviando…' : 'Alerta de prueba'}</button>
          <button disabled={!!busy} onClick={() => send('summary')} className="btn"><Icon name="doc" size={15} />{busy === 'summary' ? 'Enviando…' : 'Resumen 24 h'}</button>
        </div>
        {res && (
          <div className="animate-slide space-y-2">
            <div className={`text-xs ${tone}`}><b>{res.status === 'sent' ? 'Enviado' : res.status === 'simulated' ? 'Modo simulado' : 'Error'}</b>{res.http_status ? ` · HTTP ${res.http_status}` : ''} — <span className="text-ink-200">{res.detail}</span></div>
            {res.html && <TgBubble html={res.html} />}
          </div>
        )}
      </div>
    </section>
  );
}
