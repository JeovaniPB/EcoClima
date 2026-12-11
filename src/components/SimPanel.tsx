'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import type { Scenario, Settings } from '@/lib/types';

const SCENARIOS: { id: Scenario; label: string; icon: string; hint: string }[] = [
  { id: 'door_open', label: 'Puerta abierta > 5 min', icon: '🚪', hint: 'Fuga térmica' },
  { id: 'empty_ac', label: 'Aula vacía con A/C', icon: '❄️', hint: 'Desperdicio' },
  { id: 'high_load', label: 'Alta carga térmica', icon: '🔥', hint: 'ΔT crítico' },
  { id: 'normal', label: 'Condición normal', icon: '✅', hint: 'Eficiente' },
  { id: 'ttn_event', label: 'Evento tipo TTN', icon: '📡', hint: 'Con RSSI y SNR' },
];

export default function SimPanel({ settings, roomId, onSettings, refresh }: { settings: Settings | null; roomId: string | null; onSettings: (p: Partial<Settings>) => void; refresh: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<{ ok: boolean; text: string } | null>(null);
  const [testRes, setTestRes] = useState<any>(null);
  if (!settings) return <div className="card h-96 animate-pulse" />;
  const auto = settings.sim_mode === 'auto';

  const trigger = async (s: Scenario) => {
    setBusy(s);
    const r = await api('/api/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario: s, room_id: roomId }) });
    setLog(r.ok ? { ok: true, text: r.alerts?.length ? `${r.alerts.length} evento(s): ${r.alerts.map((a: any) => a.type).join(', ')}` : 'Lectura registrada sin alertas' } : { ok: false, text: r.error });
    setBusy(null); refresh();
  };
  const test = async () => {
    setBusy('test'); setTestRes(null);
    setTestRes(await api('/api/alerts/test', { method: 'POST' }));
    setBusy(null); refresh();
  };

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-ink-50">🎛️ Control de simulación</h2>
        <span className={`rounded-full px-2 py-0.5 text-[11px] ${auto ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>{auto ? 'AUTO' : 'TTN LIVE'}</span>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-ink-900 p-1">
        {(['auto', 'ttn_live'] as const).map((m) => (
          <button key={m} onClick={() => onSettings({ sim_mode: m })} className={`rounded-lg px-2 py-1.5 text-sm transition ${settings.sim_mode === m ? 'bg-eco text-white shadow' : 'text-ink-200 hover:text-ink-50'}`}>
            {m === 'auto' ? 'Simulación automática' : 'Modo espera / TTN Live'}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-2 gap-2 transition ${auto ? '' : 'pointer-events-none opacity-40'}`}>
        <label className="text-xs text-ink-200">Intervalo
          <select className="input mt-1" value={settings.sim_interval_s} onChange={(e) => onSettings({ sim_interval_s: +e.target.value })}>
            {[2, 5, 10, 30, 60].map((n) => <option key={n} value={n}>{n} s</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-200">Perfil de aula
          <select className="input mt-1" value={settings.sim_profile} onChange={(e) => onSettings({ sim_profile: e.target.value as Settings['sim_profile'] })}>
            <option value="aula">Aula estándar</option><option value="laboratorio">Laboratorio (más calor)</option><option value="auditorio">Auditorio</option>
          </select>
        </label>
      </div>
      {!auto && <p className="text-xs text-amber-400">En espera: sólo se registran datos recibidos en <code>/api/telemetry/ingest</code> y los botones manuales.</p>}

      <div className="space-y-2">
        <div className="text-xs uppercase tracking-wide text-ink-200">Escenarios instantáneos</div>
        {SCENARIOS.map((s) => (
          <button key={s.id} disabled={!!busy} onClick={() => trigger(s.id)} className="btn w-full !justify-between">
            <span>{s.icon} {s.label}</span><span className="text-xs text-ink-200">{busy === s.id ? '…' : s.hint}</span>
          </button>
        ))}
      </div>
      {log && <div className={`animate-slide rounded-lg px-3 py-2 text-xs ${log.ok ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{log.text}</div>}

      <div className="border-t border-ink-700 pt-3">
        <button disabled={!!busy} onClick={test} className="btn btn-primary w-full">{busy === 'test' ? 'Enviando…' : '📨 Disparar alerta de prueba a n8n (Telegram)'}</button>
        {testRes && (
          <div className={`mt-2 animate-slide rounded-lg px-3 py-2 text-xs ${testRes.status === 'sent' ? 'bg-emerald-500/10 text-emerald-400' : testRes.status === 'simulated' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
            <b>{testRes.status === 'sent' ? '✔ Enviado' : testRes.status === 'simulated' ? '◐ Modo simulado' : '✖ Error'}</b>{testRes.http_status ? ` (HTTP ${testRes.http_status})` : ''} — {testRes.detail}
            <details className="mt-1 text-ink-200"><summary className="cursor-pointer">Ver payload enviado</summary><pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap text-[10px]">{JSON.stringify(testRes.sent_payload, null, 2)}</pre></details>
          </div>
        )}
      </div>
    </section>
  );
}
