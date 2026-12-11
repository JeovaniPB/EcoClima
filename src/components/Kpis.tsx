import type { TelemetryData } from '@/lib/client';
import type { Settings } from '@/lib/types';

function Kpi({ label, value, sub, tone = 'text-ink-50', icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string; icon: string }) {
  return (
    <div className="card animate-pop">
      <div className="flex items-center justify-between text-xs text-ink-200"><span>{label}</span><span className="text-base">{icon}</span></div>
      <div className={`mt-1 text-3xl font-semibold tabular-nums ${tone}`}>{value}</div>
      <div className="mt-1 text-xs text-ink-200">{sub}</div>
    </div>
  );
}

export default function Kpis({ tele, settings, roomName }: { tele: TelemetryData | null; settings: Settings | null; roomName?: string }) {
  const r = tele?.latest, s = tele?.summary;
  if (!r || !s || !settings) return <div className="card h-28 animate-pulse" />;
  const delta = +(r.temp_out - r.temp_in).toFixed(1);
  const deltaTone = delta >= settings.delta_critical ? 'text-red-400' : delta >= settings.delta_critical * 0.7 ? 'text-amber-400' : 'text-emerald-400';
  const occupied = r.presence || r.people > 0;
  const doorWarn = r.door_open && r.door_open_minutes >= settings.door_minutes;
  const net = s.saved_mxn - s.waste_mxn;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
      <Kpi icon="🌡️" label="Interior vs. exterior" value={<>{r.temp_in}° <span className="text-lg text-ink-200">/ {r.temp_out}°</span></>} sub={<>ΔT <b className={deltaTone}>{delta} °C</b> · {roomName}</>} />
      <Kpi icon="👥" label="Ocupación" value={occupied ? `${r.people} pers.` : 'Vacía'} tone={occupied ? 'text-sky-400' : 'text-ink-200'} sub={`Presencia ${r.presence ? 'sí' : 'no'} · ultrasónicos ${r.people}${!occupied && r.empty_minutes ? ` · ${r.empty_minutes} min sin uso` : ''}`} />
      <Kpi icon="🚪" label="Puerta" value={r.door_open ? 'Abierta' : 'Cerrada'} tone={doorWarn ? 'text-red-400' : r.door_open ? 'text-amber-400' : 'text-emerald-400'} sub={r.door_open ? `${r.door_open_minutes} min (umbral ${settings.door_minutes}) · A/C ${r.ac_on ? 'ON' : 'OFF'}` : `A/C ${r.ac_on ? 'encendido' : 'apagado'}`} />
      <Kpi icon="💸" label="Desperdicio estimado (24 h)" value={`$${s.waste_mxn.toFixed(2)}`} tone={s.waste_mxn > 0 ? 'text-red-400' : 'text-emerald-400'} sub={`${s.waste_kwh} kWh · $${settings.tariff_mxn_kwh}/kWh MXN`} />
      <Kpi icon="🌱" label="Ahorro estimado (24 h)" value={`$${s.saved_mxn.toFixed(2)}`} tone="text-emerald-400" sub={<>{s.saved_kwh} kWh · balance <b className={net >= 0 ? 'text-emerald-400' : 'text-red-400'}>{net >= 0 ? '+' : ''}${net.toFixed(2)}</b> · {s.active_alerts} alerta(s) activa(s)</>} />
    </div>
  );
}
