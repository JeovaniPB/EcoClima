'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import type { Profile, Room } from '@/lib/types';
import { Icon } from './Icons';

const PROFILES: { id: Profile; label: string; hint: string; cap: number }[] = [
  { id: 'aula', label: 'Aula', hint: 'Salón estándar', cap: 40 },
  { id: 'laboratorio', label: 'Laboratorio', hint: 'Equipos que calientan', cap: 25 },
  { id: 'auditorio', label: 'Auditorio', hint: 'Mucha gente, techo alto', cap: 120 },
];

function Shell({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-[pop_.2s_ease-out] place-items-center bg-black/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="card max-h-[92vh] w-full max-w-lg animate-pop space-y-4 overflow-auto !bg-ink-800" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="flex items-start justify-between"><div><div className="eyebrow">{eyebrow}</div><h2 className="text-lg font-semibold text-ink-50">{title}</h2></div><button className="btn btn-ghost !px-2 !py-2" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={16} /></button></div>
        {children}
      </div>
    </div>
  );
}

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1600); } catch { /* sin permiso de portapapeles */ } };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between"><span className="eyebrow">{label}</span>
        <button onClick={copy} className="flex items-center gap-1 text-[11px] text-ink-200 transition hover:text-eco"><Icon name={ok ? 'check' : 'copy'} size={13} />{ok ? 'Copiado' : 'Copiar'}</button></div>
      <pre className="max-h-44 overflow-auto rounded-lg border border-ink-700 bg-ink-900/80 p-2.5 text-[11.5px] leading-5 text-ink-100"><code>{text}</code></pre>
    </div>
  );
}

/** Cómo conectar el sensor de un aula, o la estación exterior global. */
export function ConnectBody({ kind, room, authOn }: { kind: 'room' | 'outdoor'; room?: Room; authOn: boolean }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}${kind === 'room' ? '/api/telemetry/ingest' : '/api/outdoor'}`;
  const json = kind === 'room'
    ? JSON.stringify({ source: 'ttn', room_id: room?.id, temp_in: 25.4, humidity: 55, people: 12, presence: true, door_open: false, door_open_minutes: 0, empty_minutes: 0, ac_on: true }, null, 2)
    : JSON.stringify({ temp: 34.2, humidity: 48, device_id: 'estacion-exterior' }, null, 2);
  const hdr = authOn ? ` -H "x-api-key: TU_INGEST_API_KEY"` : '';
  const curl = `curl -X POST ${url} -H "content-type: application/json"${hdr} -d '${JSON.stringify(JSON.parse(json))}'`;
  return (
    <div className="space-y-3 text-[13px] text-ink-100">
      <p className="text-ink-200">
        {kind === 'room'
          ? <>Configura el webhook de TTN para que mande el payload decodificado de este sensor. El campo <code className="text-eco">room_id</code> es lo que lo une a <b className="text-ink-50">{room?.name}</b>. No envíes <code>temp_out</code>: se toma de la estación exterior.</>
          : <>Un único sensor exterior alimenta a <b className="text-ink-50">todas</b> las aulas. Mientras no haya uno real (o pasen 30 min sin datos), el sistema simula el clima del Istmo.</>}
      </p>
      <CopyBlock label="Endpoint (POST)" text={url} />
      <CopyBlock label="Cuerpo JSON de ejemplo" text={json} />
      <CopyBlock label="Probar desde terminal" text={curl} />
      {authOn && <p className="text-[11px] text-heat">INGEST_API_KEY está activa: TTN debe mandar el header <code>x-api-key</code> (Additional headers del webhook).</p>}
      <p className="text-[11px] text-ink-200">También acepta el uplink crudo de TTN v3 con el Payload Formatter ya aplicado (<code>uplink_message.decoded_payload</code>).</p>
    </div>
  );
}

export function ConnectModal({ kind, room, authOn, onClose }: { kind: 'room' | 'outdoor'; room?: Room; authOn: boolean; onClose: () => void }) {
  return <Shell eyebrow="Conectar sensor" title={kind === 'room' ? `Sensor de ${room?.name}` : 'Estación exterior'} onClose={onClose}><ConnectBody kind={kind} room={room} authOn={authOn} /></Shell>;
}

export function AddRoomModal({ authOn, onClose, onCreated }: { authOn: boolean; onClose: () => void; onCreated: (r: Room) => void }) {
  const [name, setName] = useState('');
  const [profile, setProfile] = useState<Profile>('aula');
  const [capacity, setCapacity] = useState(40);
  const [demo, setDemo] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [created, setCreated] = useState<Room | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await api('/api/rooms', { method: 'POST', body: JSON.stringify({ name, profile, capacity, demo }) });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? 'No se pudo crear el aula');
    setCreated(r.room); onCreated(r.room);
  };

  if (created) return (
    <Shell eyebrow="Aula creada" title={created.name} onClose={onClose}>
      <div className="flex items-center gap-2 rounded-lg border border-eco/30 bg-eco/10 px-3 py-2 text-[13px] text-eco"><Icon name="check" size={16} />Listo. Ya aparece en el panel{demo ? ' con 24 h de datos de ejemplo' : ''}.</div>
      <ConnectBody kind="room" room={created} authOn={authOn} />
      <div className="flex justify-end"><button className="btn btn-primary" onClick={onClose}>Entendido</button></div>
    </Shell>
  );

  return (
    <Shell eyebrow="Nueva aula" title="Agregar aula o laboratorio" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs text-ink-200">Nombre
          <input autoFocus required minLength={2} maxLength={40} className="input mt-1" placeholder="Ej. Aula B-3, Lab. de Redes…" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div>
          <div className="mb-1 text-xs text-ink-200">Tipo</div>
          <div className="grid grid-cols-3 gap-2">
            {PROFILES.map((p) => (
              <button type="button" key={p.id} onClick={() => { setProfile(p.id); setCapacity(p.cap); }} aria-pressed={profile === p.id}
                className={`rounded-xl border px-2 py-2.5 text-left transition ${profile === p.id ? 'border-eco bg-eco/10 shadow-[0_0_0_1px_rgb(52_211_153/.4)]' : 'border-ink-700 bg-ink-900/50 hover:border-ink-500'}`}>
                <div className="text-sm font-medium text-ink-50">{p.label}</div><div className="text-[10.5px] leading-tight text-ink-200">{p.hint}</div>
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs text-ink-200">Capacidad (personas)
          <input type="number" min={1} max={500} required className="input mt-1" value={capacity} onChange={(e) => setCapacity(+e.target.value)} />
        </label>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-ink-700 bg-ink-900/40 p-2.5 text-[13px] text-ink-100">
          <input type="checkbox" className="mt-0.5 accent-emerald-400" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
          <span>Cargar 24 h de datos de ejemplo<span className="block text-[11px] text-ink-200">Para ver gráficas desde el primer minuto. Desmárcalo si ya vas a conectar el sensor real.</span></span>
        </label>
        {err && <div className="animate-slide rounded-lg bg-alarm/10 px-3 py-2 text-xs text-alarm">{err}</div>}
        <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn btn-primary" disabled={busy || name.trim().length < 2}>{busy ? 'Creando…' : 'Crear aula'}</button></div>
      </form>
    </Shell>
  );
}
