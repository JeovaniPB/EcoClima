import { NextRequest, NextResponse } from 'next/server';
import { getSettings, saveSettings } from '@/lib/db';
import { n8nUrl } from '@/lib/n8n';
import type { Settings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = await getSettings();
  return NextResponse.json({ settings: s, n8n_from_env: !!(process.env.N8N_ALERT_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL), n8n_effective: !!n8nUrl(s) });
}

const NUM: (keyof Settings)[] = ['door_minutes', 'empty_minutes', 'delta_critical', 'tariff_mxn_kwh', 'ac_power_kw', 'door_leak_factor', 'sim_interval_s'];

export async function PUT(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const patch: Partial<Settings> = {};
  for (const k of NUM) if (b[k] !== undefined) { const n = Number(b[k]); if (!Number.isFinite(n) || n < 0) return NextResponse.json({ error: `${k} inválido` }, { status: 422 }); (patch as Record<string, unknown>)[k] = n; }
  if (patch.sim_interval_s !== undefined) patch.sim_interval_s = Math.max(1, patch.sim_interval_s);
  if (typeof b.auto_notify === 'boolean') patch.auto_notify = b.auto_notify;
  if (typeof b.n8n_url === 'string') patch.n8n_url = b.n8n_url.trim();
  if (['auto', 'ttn_live'].includes(b.sim_mode)) patch.sim_mode = b.sim_mode;
  if (['aula', 'laboratorio', 'auditorio'].includes(b.sim_profile)) patch.sim_profile = b.sim_profile;
  if (typeof b.sim_room === 'string') patch.sim_room = b.sim_room;
  return NextResponse.json({ settings: await saveSettings(patch) });
}
