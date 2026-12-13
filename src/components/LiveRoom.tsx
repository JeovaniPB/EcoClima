'use client';
import { advice } from '@/lib/energy';
import type { Reading, Room, Settings } from '@/lib/types';
import { CountUp, timeAgo } from './ui';

/** Esquema vivo del aula: el A/C sopla, la puerta se abre, entra calor y la gente aparece según los sensores. */
export default function LiveRoom({ r, room, s }: { r: Reading | null; room?: Room; s: Settings | null }) {
  if (!r || !s) return <div className="card skeleton h-[340px]" />;
  const occ = r.presence || r.people > 0;
  const delta = r.temp_out - r.temp_in;
  const leak = r.door_open && r.ac_on;
  const heat = Math.min(1, Math.max(0, (r.temp_in - 23) / 7)); // 23 °C frío … 30 °C caliente
  const shown = Math.min(r.people, 28);
  const people = Array.from({ length: shown }, (_, i) => ({ x: 70 + (i % 14) * 17 + (Math.floor(i / 14) % 2) * 8, y: 168 + Math.floor(i / 14) * 22, i }));
  const tone = r.temp_in >= 28 ? 'text-alarm' : r.temp_in >= 26 ? 'text-heat' : 'text-eco';

  return (
    <section className="card rise flex flex-col" style={{ ['--d' as string]: '120ms' }}>
      <div className="flex items-start justify-between">
        <div>
          <div className="eyebrow">Sala en vivo</div>
          <h2 className="mt-0.5 text-lg font-semibold text-ink-50">{room?.name ?? r.room_id}</h2>
        </div>
        <div className="text-right text-[11px] text-ink-200">
          <div className="flex items-center justify-end gap-1.5"><span className={`relative h-1.5 w-1.5 rounded-full bg-eco live-dot`} />{r.source === 'ttn' ? 'Sensor TTN' : 'Simulación'}</div>
          <div>{timeAgo(r.ts)}</div>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-xl border border-ink-700">
        <svg viewBox="0 0 400 240" className="block w-full" role="img" aria-label={`Aula con ${r.people} personas, puerta ${r.door_open ? 'abierta' : 'cerrada'}, A/C ${r.ac_on ? 'encendido' : 'apagado'}`}>
          <defs>
            <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={`rgb(${Math.round(56 + heat * 195)} ${Math.round(189 - heat * 50)} ${Math.round(248 - heat * 170)})`} stopOpacity=".28" style={{ transition: 'stop-color 1.2s' }} />
              <stop offset="1" stopColor={`rgb(${Math.round(56 + heat * 195)} ${Math.round(189 - heat * 50)} ${Math.round(248 - heat * 170)})`} stopOpacity=".06" style={{ transition: 'stop-color 1.2s' }} />
            </linearGradient>
          </defs>
          <rect width="400" height="240" fill="rgb(var(--c-900))" />
          <rect x="24" y="22" width="320" height="188" rx="10" fill="url(#wall)" stroke="rgb(var(--c-500))" strokeWidth="1.5" />
          <line x1="24" y1="196" x2="344" y2="196" stroke="rgb(var(--c-500))" strokeWidth="1.5" />
          {/* Ventana */}
          <rect x="130" y="52" width="86" height="46" rx="4" fill="rgb(var(--c-800))" stroke="rgb(var(--c-500))" />
          <path d="M173 52v46M130 75h86" stroke="rgb(var(--c-500))" strokeWidth=".8" />

          {/* A/C */}
          <g>
            <rect x="44" y="38" width="76" height="22" rx="6" fill="rgb(var(--c-800))" stroke={r.ac_on ? '#38bdf8' : 'rgb(var(--c-500))'} strokeWidth="1.5" />
            <rect x="52" y="52" width="60" height="2.5" rx="1" fill={r.ac_on ? '#38bdf8' : 'rgb(var(--c-500))'} opacity=".7" />
            <circle cx="108" cy="46" r="2.4" fill={r.ac_on ? '#34d399' : 'rgb(var(--c-500))'} />
            {r.ac_on && [0, 1, 2].map((k) => (
              <path key={k} d={`M${58 + k * 22} 64 q 6 12 0 24 t 0 24`} stroke="#38bdf8" strokeWidth="1.6" fill="none" strokeLinecap="round" className="air" style={{ animationDelay: `${k * 0.25}s`, opacity: 0.75 }} />
            ))}
          </g>

          {/* Puerta (bisagra a la derecha) */}
          <g>
            <rect x="320" y="92" width="24" height="104" fill="rgb(var(--c-900))" />
            <g style={{ transformOrigin: '344px 144px', transform: r.door_open ? 'scaleX(.18)' : 'none', transition: 'transform .8s cubic-bezier(.2,.8,.2,1)' }}>
              <rect x="320" y="92" width="24" height="104" rx="2" fill="rgb(var(--c-700))" stroke={r.door_open && leak ? '#fb923c' : 'rgb(var(--c-500))'} strokeWidth="1.5" />
              <circle cx="328" cy="146" r="2" fill="rgb(var(--c-200))" />
            </g>
          </g>
          {/* Calor entrando */}
          {leak && [0, 1, 2].map((k) => (
            <path key={k} d={`M392 ${112 + k * 28} H 348`} stroke="#fb923c" strokeWidth="2.4" fill="none" strokeLinecap="round" className="air" style={{ animationDelay: `${k * 0.2}s` }} />
          ))}
          {r.door_open && <text x="368" y="104" fontSize="9" fill={leak ? '#fb923c' : 'rgb(var(--c-200))'} textAnchor="middle" fontWeight="600">{r.door_open_minutes} min</text>}

          {/* Personas */}
          {people.map((p) => (
            <g key={p.i} style={{ animation: `rise .5s ${Math.min(p.i * 20, 400)}ms both` }}>
              <circle cx={p.x} cy={p.y} r="4.2" fill="#34d399" />
              <path d={`M${p.x - 5} ${p.y + 15} q 0 -8 5 -8 t 5 8 Z`} fill="#34d399" opacity=".8" />
            </g>
          ))}
          {!occ && (
            <text x="184" y="168" fontSize="11" fill="rgb(var(--c-200))" textAnchor="middle" letterSpacing="2">AULA VACÍA{r.empty_minutes ? ` · ${r.empty_minutes} MIN` : ''}</text>
          )}
          {r.people > shown && <text x="338" y="226" fontSize="10" fill="rgb(var(--c-200))" textAnchor="end">+{r.people - shown}</text>}
          <text x="34" y="226" fontSize="10" fill="rgb(var(--c-200))" letterSpacing="1.5">EXT {r.temp_out.toFixed(1)}°</text>
        </svg>

        {/* Lectura grande */}
        <div className="pointer-events-none absolute right-3 top-3 text-right">
          <div className={`num text-4xl font-semibold leading-none ${tone}`}><CountUp value={r.temp_in} decimals={1} /><span className="text-xl text-ink-200">°C</span></div>
          <div className="mt-1 text-[11px] text-ink-200">interior · ΔT <b className={delta >= s.delta_critical ? 'text-alarm' : 'text-ink-100'}>{delta >= 0 ? '+' : ''}{delta.toFixed(1)}°</b></div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
        <Pill label="A/C" value={r.ac_on ? 'Encendido' : 'Apagado'} on={r.ac_on} color="text-cold" />
        <Pill label="Puerta" value={r.door_open ? `Abierta ${r.door_open_minutes} min` : 'Cerrada'} on={!r.door_open} color="text-eco" warn={leak} />
        <Pill label="Ocupación" value={occ ? `${r.people}${room ? ` / ${room.capacity}` : ''}` : 'Vacía'} on={occ} color="text-eco" />
      </div>
      {(() => {
        const a = advice(r, s);
        const c = { ok: 'border-eco/30 bg-eco/10 text-eco', warn: 'border-heat/30 bg-heat/10 text-heat', bad: 'border-alarm/40 bg-alarm/10 text-alarm' }[a.tone];
        return (
          <div key={a.title} className={`mt-3 animate-slide rounded-xl border px-3 py-2 ${c}`}>
            <div className="text-[13px] font-semibold">{a.title}</div>
            <div className="mt-0.5 text-[12px] leading-snug text-ink-100">{a.text}</div>
          </div>
        );
      })()}
      {r.humidity != null && <div className="mt-2 text-center text-[11px] text-ink-200">Humedad {r.humidity}%{r.rssi != null ? ` · señal ${r.rssi} dBm / SNR ${r.snr} dB` : ''}</div>}
    </section>
  );
}

function Pill({ label, value, on, color, warn }: { label: string; value: string; on: boolean; color: string; warn?: boolean }) {
  return (
    <div className={`rounded-lg border px-2 py-1.5 transition-colors duration-500 ${warn ? 'border-heat/50 bg-heat/10' : 'border-ink-700 bg-ink-900/50'}`}>
      <div className="eyebrow !text-[9px]">{label}</div>
      <div className={`mt-0.5 font-medium ${warn ? 'text-heat' : on ? color : 'text-ink-200'}`}>{value}</div>
    </div>
  );
}
