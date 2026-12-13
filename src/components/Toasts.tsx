'use client';
import { useEffect, useRef, useState } from 'react';
import type { AlertEvent } from '@/lib/types';
import { Icon } from './Icons';

interface Toast { id: number; e: AlertEvent }
const COL = { critical: ['border-alarm/50', 'bg-alarm', 'text-alarm'], warning: ['border-heat/50', 'bg-heat', 'text-heat'], info: ['border-cold/50', 'bg-cold', 'text-cold'] } as const;

/** Avisa en pantalla de cada alerta nueva (no de info) y, si está activado, emite un pitido breve. */
export default function Toasts({ events, sound, roomName }: { events: AlertEvent[]; sound: boolean; roomName: (id: string) => string }) {
  const [list, setList] = useState<Toast[]>([]);
  const seen = useRef<number | null>(null);

  useEffect(() => {
    const alerts = events.filter((e) => e.type !== 'info');
    const maxId = Math.max(0, ...events.map((e) => e.id));
    if (seen.current === null) { seen.current = maxId; return; } // no avisar del histórico al cargar
    const fresh = alerts.filter((e) => e.id > (seen.current ?? 0)).slice(0, 3);
    seen.current = Math.max(seen.current, maxId);
    if (!fresh.length) return;
    setList((l) => [...fresh.map((e) => ({ id: e.id, e })), ...l].slice(0, 4));
    fresh.forEach((e) => setTimeout(() => setList((l) => l.filter((t) => t.id !== e.id)), 6500));
    if (sound) beep(fresh[0].severity === 'critical');
  }, [events, sound]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      {list.map(({ id, e }) => {
        const [b, bar, tx] = COL[e.severity];
        return (
          <div key={id} role="status" className={`pointer-events-auto relative overflow-hidden rounded-xl border ${b} bg-ink-800/95 p-3 pr-9 shadow-2xl backdrop-blur-xl`} style={{ animation: 'toastIn .45s cubic-bezier(.2,.8,.2,1)' }}>
            <div className={`eyebrow ${tx}`}>{e.severity === 'critical' ? 'Alerta crítica' : 'Advertencia'} · {roomName(e.room_id)}</div>
            <div className="mt-1 text-[13px] leading-snug text-ink-100">{e.message}</div>
            <button aria-label="Cerrar" className="absolute right-2 top-2 text-ink-400 hover:text-ink-50" onClick={() => setList((l) => l.filter((t) => t.id !== id))}><Icon name="close" size={14} /></button>
            <span className={`absolute inset-x-0 bottom-0 h-0.5 origin-left ${bar}`} style={{ animation: 'toastBar 6.5s linear forwards' }} />
          </div>
        );
      })}
    </div>
  );
}

function beep(critical: boolean) {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [0, 0.16].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = critical ? (i ? 660 : 880) : 740;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.14);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16);
    });
    setTimeout(() => ctx.close(), 600);
  } catch { /* audio no disponible */ }
}
