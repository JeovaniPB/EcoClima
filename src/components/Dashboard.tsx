'use client';
import { useEffect, useState } from 'react';
import { api, useDashboard } from '@/lib/client';
import type { Settings } from '@/lib/types';
import StatusBar from './StatusBar';
import Kpis from './Kpis';
import SimPanel from './SimPanel';
import Charts from './Charts';
import EventFeed from './EventFeed';
import SettingsModal from './SettingsModal';

export default function Dashboard() {
  const [room, setRoom] = useState<string | null>(null);
  const [hours, setHours] = useState(6);
  const [filter, setFilter] = useState('all');
  const [showSettings, setShowSettings] = useState(false);
  const [dark, setDark] = useState(true);
  const { tele, events, health, settings, n8nEnv, refresh, setSettings } = useDashboard(room, hours, filter);

  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  const toggleTheme = () => {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('eco-theme', next ? 'dark' : 'light');
  };

  // Simulación automática dirigida por el cliente: 1 tick = 1 minuto simulado
  const auto = settings?.sim_mode === 'auto';
  const interval = settings?.sim_interval_s ?? 5;
  const activeRoom = room ?? settings?.sim_room ?? null;
  useEffect(() => {
    if (!auto || !activeRoom) return;
    const id = setInterval(() => api('/api/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario: 'auto', room_id: activeRoom }) }).then(refresh), interval * 1000);
    return () => clearInterval(id);
  }, [auto, interval, activeRoom, refresh]);

  const updateSettings = async (patch: Partial<Settings>) => {
    setSettings((s) => (s ? { ...s, ...patch } : s));
    const r = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) });
    if (r.settings) setSettings(r.settings);
    refresh();
  };

  const rooms = tele?.rooms ?? [];
  const current = rooms.find((r) => r.id === tele?.room);

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-eco/15 text-xl">🌿</div>
          <div>
            <h1 className="text-xl font-semibold leading-tight text-ink-50">EcoClima <span className="text-eco">UNISTMO</span></h1>
            <p className="text-xs text-ink-200">Monitoreo ambiental · ocupación · eficiencia energética</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto" value={tele?.room ?? ''} onChange={(e) => { setRoom(e.target.value); updateSettings({ sim_room: e.target.value }); }}>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button className="btn" onClick={toggleTheme} aria-label="Cambiar tema">{dark ? '☀️ Claro' : '🌙 Oscuro'}</button>
          <button className="btn btn-primary" onClick={() => setShowSettings(true)}>⚙️ Configuración</button>
        </div>
      </header>

      <StatusBar health={health} />
      <Kpis tele={tele} settings={settings} roomName={current?.name} />

      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        <SimPanel settings={settings} roomId={tele?.room ?? null} onSettings={updateSettings} refresh={refresh} />
        <Charts tele={tele} events={events} hours={hours} setHours={setHours} />
      </div>

      <EventFeed events={events} filter={filter} setFilter={setFilter} rooms={rooms} />

      {showSettings && settings && (
        <SettingsModal settings={settings} n8nEnv={n8nEnv} health={health} onClose={() => setShowSettings(false)} onSave={updateSettings} />
      )}
    </div>
  );
}
