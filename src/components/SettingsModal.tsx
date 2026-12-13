'use client';
import { useState } from 'react';
import type { HealthReport, Settings } from '@/lib/types';
import { Icon } from './Icons';

const F: [keyof Settings, string, string][] = [
  ['door_minutes', 'Minutos de puerta abierta', 'min'], ['empty_minutes', 'Minutos de aula vacía con A/C', 'min'],
  ['delta_critical', 'ΔT crítico (ext − int)', '°C'], ['tariff_mxn_kwh', 'Tarifa estimada', 'MXN/kWh'],
  ['ac_power_kw', 'Potencia del A/C', 'kW'], ['door_leak_factor', 'Factor de fuga con puerta abierta', '0–1'],
];

export default function SettingsModal({ settings, n8nEnv, health, onClose, onSave }: { settings: Settings; n8nEnv: boolean; health: HealthReport | null; onClose: () => void; onSave: (p: Partial<Settings>) => Promise<void> | void }) {
  const [f, setF] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const save = async () => { await onSave({ ...f }); setSaved(true); setTimeout(onClose, 600); };
  const ttnUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/telemetry/ingest` : '/api/telemetry/ingest';
  return (
    <div className="fixed inset-0 z-50 grid animate-[pop_.2s_ease-out] place-items-center bg-black/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="card max-h-[90vh] w-full max-w-xl animate-pop space-y-4 overflow-auto !bg-ink-800" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><div><div className="eyebrow">Ajustes</div><h2 className="text-lg font-semibold text-ink-50">Umbrales, tarifa y alertas</h2></div><button className="btn btn-ghost !px-2 !py-2" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={16} /></button></div>
        <div className="grid grid-cols-2 gap-3">
          {F.map(([k, label, unit]) => (
            <label key={k} className="text-xs text-ink-200">{label} <span className="text-ink-400">({unit})</span>
              <input type="number" step="any" min={0} className="input mt-1" value={f[k] as number} onChange={(e) => setF({ ...f, [k]: e.target.value === '' ? 0 : +e.target.value })} />
            </label>
          ))}
        </div>
        <fieldset className="space-y-2 rounded-xl border border-ink-700 p-3">
          <legend className="px-1 text-xs text-ink-200">n8n / Telegram</legend>
          <input className="input" placeholder="https://n8n.tu-dominio/webhook/ecoclima-alert" value={f.n8n_url} disabled={n8nEnv} onChange={(e) => setF({ ...f, n8n_url: e.target.value })} />
          <p className="text-[11px] text-ink-200">{n8nEnv ? 'Definida por variable de entorno N8N_ALERT_WEBHOOK_URL / N8N_WEBHOOK_URL (tiene prioridad).' : 'Se usa si no hay variable de entorno. Vacío = envío simulado.'}</p>
          <label className="flex items-center gap-2 text-sm text-ink-100"><input type="checkbox" checked={f.auto_notify} onChange={(e) => setF({ ...f, auto_notify: e.target.checked })} /> Notificar alertas automáticamente</label>
        </fieldset>
        <fieldset className="space-y-1 rounded-xl border border-ink-700 p-3 text-xs text-ink-200">
          <legend className="px-1">TheThingsNetwork</legend>
          <div>Webhook de uplinks → <code className="break-all rounded bg-ink-900 px-1 text-eco">{ttnUrl}</code></div>
          <div>Autenticación: {health?.services.ttn.auth ? 'protegida con INGEST_API_KEY (header x-api-key)' : 'abierta (define INGEST_API_KEY en producción)'}</div>
          <div>Último uplink: {health?.services.ttn.last_uplink ? new Date(health.services.ttn.last_uplink).toLocaleString('es-MX') : 'ninguno aún'}</div>
        </fieldset>
        <div className="flex justify-end gap-2"><button className="btn" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={save}>{saved ? 'Guardado' : 'Guardar cambios'}</button></div>
      </div>
    </div>
  );
}
