-- Datos iniciales: salas, ajustes y 24 h de histórico (cada 10 min) con horario de clases.
INSERT INTO rooms (id, name, profile, capacity) VALUES
  ('aula-a1',     'Aula A-1',               'aula',        40),
  ('lab-computo', 'Laboratorio de Cómputo', 'laboratorio', 25),
  ('auditorio',   'Auditorio Central',      'auditorio',   120)
ON CONFLICT (id) DO NOTHING;

INSERT INTO settings (id, data) VALUES (1, '{
  "door_minutes": 5, "empty_minutes": 10, "delta_critical": 10, "tariff_mxn_kwh": 2.8,
  "ac_power_kw": 3.5, "door_leak_factor": 0.35, "auto_notify": true, "n8n_url": "",
  "sim_mode": "auto", "sim_interval_s": 5, "sim_profile": "aula", "sim_room": "aula-a1"
}') ON CONFLICT (id) DO NOTHING;

WITH g AS (
  SELECT r.id AS room_id, r.capacity, ts,
         EXTRACT(HOUR FROM ts AT TIME ZONE 'America/Mexico_City') AS h,
         31 + 7 * sin(2 * pi() * (EXTRACT(HOUR FROM ts AT TIME ZONE 'America/Mexico_City') - 9) / 24) AS t_out
  FROM rooms r, generate_series(now() - interval '24 hours', now() - interval '10 minutes', interval '10 minutes') ts
), p AS (
  SELECT *, CASE WHEN h BETWEEN 7 AND 19 THEN GREATEST(0, round(capacity * 0.55 + (random() - 0.5) * 8))::int ELSE 0 END AS people FROM g
)
INSERT INTO telemetry (ts, source, room_id, device_id, temp_in, temp_out, humidity, presence, people, ac_on)
SELECT ts, 'simulation', room_id, 'sim-' || room_id,
       round((CASE WHEN people > 0 THEN 24.5 + people * 0.04 ELSE t_out - 3 END + (random() - 0.5) * 0.6)::numeric, 1),
       round((t_out + (random() - 0.5))::numeric, 1),
       round((45 + random() * 25)::numeric, 0), people > 0, people, people > 0
FROM p;

INSERT INTO alerts (ts, room_id, type, severity, message, source, notified, notified_at, notify_status, notify_detail) VALUES
  (now() - interval '3 hours',  'aula-a1',     'door_open',  'warning',  'Puerta abierta 7 min con A/C encendido en Aula A-1 (fuga térmica)', 'simulation', true, now() - interval '3 hours', 'simulated', 'Dato de ejemplo'),
  (now() - interval '90 minutes','lab-computo','empty_ac',   'critical', 'Laboratorio de Cómputo vacío 25 min con A/C encendido',              'simulation', true, now() - interval '90 minutes', 'simulated', 'Dato de ejemplo'),
  (now() - interval '30 minutes','auditorio',  'high_delta', 'warning',  'Alta carga térmica en Auditorio Central: ΔT 10.4 °C',               'simulation', false, NULL, 'none', NULL);
