'use client';
import { useEffect, useState } from 'react';
import { api, useDashboard } from '@/lib/client';
import type { Room, Settings } from '@/lib/types';
import Charts from './Charts';
import EventFeed from './EventFeed';
import Hero from './Hero';
import { Icon, Logo } from './Icons';
import LiveRoom from './LiveRoom';
import OutdoorCard from './OutdoorCard';
import { AddRoomModal, ConnectModal } from './RoomModal';
import RoomsGrid from './RoomsGrid';
import SettingsModal from './SettingsModal';
import SimPanel from './SimPanel';
import StatusBar from './StatusBar';
import Toasts from './Toasts';

export default function Dashboard() {
  const [room, setRoom] = useState<string | null>(null);
  const [hours, setHours] = useState(6);
  const [filter, setFilter] = useState('all');
  const [showSettings, setShowSettings] = useState(false);
  const [dark, setDark] = useState(true);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [modal, setModal] = useState<{ t: 'add' } | { t: 'room'; room: Room } | { t: 'outdoor' } | null>(null);
  const [notice, setNotice] = useState('');
  const { tele, events, health, settings, n8nEnv, overview, refresh, setSettings } = useDashboard(room, hours, filter);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
    setSound(localStorage.getItem('eco-sound') === '1');
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 1000);
    // Foco luminoso de las tarjetas siguiendo al cursor
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('.card');
      if (!card) return;
      const b = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - b.left}px`); card.style.setProperty('--my', `${e.clientY - b.top}px`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => { clearInterval(clock); document.removeEventListener('pointermove', move); };
  }, []);

  const toggleTheme = () => {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('eco-theme', next ? 'dark' : 'light');
  };
  const toggleSound = () => { const n = !sound; setSound(n); localStorage.setItem('eco-sound', n ? '1' : '0'); };

  // Simulación automática dirigida por el cliente: 1 tick = 1 minuto simulado
  const auto = settings?.sim_mode === 'auto';
  const interval = settings?.sim_interval_s ?? 5;
  const roomIds = (tele?.rooms ?? []).map((r) => r.id).join(',');
  useEffect(() => {
    if (!auto || !roomIds) return;
    const tick = () => Promise.all(roomIds.split(',').map((id) => api('/api/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario: 'auto', room_id: id }) }))).then(refresh);
    const id = setInterval(tick, interval * 1000);
    return () => clearInterval(id);
  }, [auto, interval, roomIds, refresh]);

  const updateSettings = async (patch: Partial<Settings>) => {
    setSettings((s) => (s ? { ...s, ...patch } : s));
    const r = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) });
    if (r.settings) setSettings(r.settings);
    refresh();
  };
  const selectRoom = (id: string) => { setRoom(id); updateSettings({ sim_room: id }); };
  const say = (t: string) => { setNotice(t); setTimeout(() => setNotice(''), 4200); };
  const deleteRoom = async (id: string) => {
    const r = await api(`/api/rooms?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!r.ok) return say(r.error ?? 'No se pudo eliminar');
    if ((room ?? settings?.sim_room) === id) setRoom(null);
    say('Aula eliminada'); refresh();
  };

  const rooms = tele?.rooms ?? [];
  const current = rooms.find((r) => r.id === tele?.room);
  const currentOv = overview?.rooms.find((r) => r.room.id === tele?.room);
  const nameOf = (id: string) => rooms.find((r) => r.id === id)?.name ?? id;

  return (
    <div className="mx-auto max-w-[1560px] space-y-3 p-3 md:p-6">
      <Toasts events={events} sound={sound} roomName={nameOf} />

      <header className="rise flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-3.5">
          <Logo size={44} />
          <div>
            <h1 className="text-[22px] font-semibold leading-none tracking-tight text-ink-50">EcoClima <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-lime-300 bg-clip-text text-transparent">UNISTMO</span></h1>
            <p className="mt-1 text-xs text-ink-200">Control climático y energético · Tehuantepec, Oaxaca</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden text-right sm:block">
            <div className="num text-lg leading-none text-ink-50">{now ? now.toLocaleTimeString('es-MX', { hour12: false }) : '--:--:--'}</div>
            <div className="mt-0.5 text-[11px] capitalize text-ink-200">{now ? now.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' }) : ''}</div>
          </div>
          <button className="btn !px-2.5" onClick={toggleSound} aria-pressed={sound} title={sound ? 'Sonido de alertas activado' : 'Activar sonido de alertas'}>
            <Icon name="bell" size={17} className={sound ? 'text-eco' : 'text-ink-200'} />{sound && <span className="text-xs text-eco">on</span>}
          </button>
          <button className="btn !px-2.5" onClick={toggleTheme} aria-label="Cambiar tema" title="Cambiar tema"><Icon name={dark ? 'sun' : 'moon'} size={17} /></button>
          <button className="btn btn-primary" onClick={() => setShowSettings(true)}><Icon name="sliders" size={16} />Ajustes</button>
        </div>
      </header>

      <StatusBar health={health} />
      <Hero rooms={overview?.rooms ?? []} alerts24h={overview?.alerts24h ?? 0} settings={settings} current={currentOv} />
      <div className="grid gap-3 lg:grid-cols-[290px_1fr]">
        <OutdoorCard o={overview?.outdoor ?? null} onConnect={() => setModal({ t: 'outdoor' })} />
        {overview ? <RoomsGrid rooms={overview.rooms} selected={tele?.room} onSelect={selectRoom} onAdd={() => setModal({ t: 'add' })} onConnect={(r) => setModal({ t: 'room', room: r })} onDelete={deleteRoom} /> : <div className="card skeleton h-44" />}
      </div>

      <div className="grid gap-3 xl:grid-cols-[400px_1fr]">
        <div className="space-y-3">
          <LiveRoom r={tele?.latest ?? null} room={current} s={settings} />
          <SimPanel settings={settings} roomId={tele?.room ?? null} onSettings={updateSettings} refresh={refresh} />
        </div>
        <Charts tele={tele} events={events} hours={hours} setHours={setHours} current={currentOv} />
      </div>

      <EventFeed events={events} filter={filter} setFilter={setFilter} rooms={rooms} room={tele?.room} />

      <footer className="pb-4 pt-2 text-center text-[11px] text-ink-400">EcoClima UNISTMO · Estimaciones de ahorro basadas en tarifa y potencia configuradas, no en medición eléctrica directa.</footer>

      {modal?.t === 'add' && <AddRoomModal authOn={!!health?.services.ttn.auth} onClose={() => setModal(null)} onCreated={(r) => { selectRoom(r.id); refresh(); }} />}
      {modal?.t === 'room' && <ConnectModal kind="room" room={modal.room} authOn={!!health?.services.ttn.auth} onClose={() => setModal(null)} />}
      {modal?.t === 'outdoor' && <ConnectModal kind="outdoor" authOn={!!health?.services.ttn.auth} onClose={() => setModal(null)} />}
      {notice && <div key={notice} role="status" className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 animate-pop rounded-full border border-ink-700 bg-ink-800/95 px-4 py-2 text-sm text-ink-50 shadow-2xl backdrop-blur">{notice}</div>}

      {showSettings && settings && <SettingsModal settings={settings} n8nEnv={n8nEnv} health={health} onClose={() => setShowSettings(false)} onSave={updateSettings} />}
    </div>
  );
}
