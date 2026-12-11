import { NextResponse } from 'next/server';
import { dbState, getSettings, lastNotify, lastUplink } from '@/lib/db';
import { n8nUrl } from '@/lib/n8n';
import type { HealthReport } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [settings, pg, ttn] = await Promise.all([getSettings(), dbState(), lastUplink('ttn')]);
  const url = n8nUrl(settings);
  const ln = lastNotify();
  const report: HealthReport = {
    status: pg.state === 'connected' ? 'ok' : 'degraded',
    time: new Date().toISOString(),
    services: {
      simulator: { mode: settings.sim_mode, interval_s: settings.sim_interval_s },
      ttn: { ready: true, endpoint: '/api/telemetry/ingest', auth: !!process.env.INGEST_API_KEY, last_uplink: ttn },
      postgres: pg,
      n8n: { configured: !!url, url: url ? url.replace(/(https?:\/\/[^/]+\/).*/, '$1…') : null, last_status: ln.status, last_at: ln.at },
    },
  };
  return NextResponse.json(report);
}
