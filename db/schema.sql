-- EcoClima UNISTMO — esquema PostgreSQL
CREATE TABLE IF NOT EXISTS rooms (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  profile   TEXT NOT NULL CHECK (profile IN ('aula','laboratorio','auditorio')),
  capacity  INT  NOT NULL DEFAULT 40
);

CREATE TABLE IF NOT EXISTS telemetry (
  id                 BIGSERIAL PRIMARY KEY,
  ts                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  source             TEXT NOT NULL CHECK (source IN ('simulation','ttn')),
  room_id            TEXT NOT NULL REFERENCES rooms(id),
  device_id          TEXT,
  temp_in            NUMERIC(5,2) NOT NULL,
  temp_out           NUMERIC(5,2) NOT NULL,
  humidity           NUMERIC(5,2),
  presence           BOOLEAN NOT NULL DEFAULT false,
  people             INT NOT NULL DEFAULT 0,
  door_open          BOOLEAN NOT NULL DEFAULT false,
  door_open_minutes  INT NOT NULL DEFAULT 0,
  empty_minutes      INT NOT NULL DEFAULT 0,
  ac_on              BOOLEAN NOT NULL DEFAULT true,
  rssi               INT,
  snr                NUMERIC(5,2),
  gateway_id         TEXT,
  waste_kw           NUMERIC(6,2) NOT NULL DEFAULT 0,
  saved_kw           NUMERIC(6,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS telemetry_room_ts ON telemetry (room_id, ts DESC);
CREATE INDEX IF NOT EXISTS telemetry_source_ts ON telemetry (source, ts DESC);

CREATE TABLE IF NOT EXISTS alerts (
  id             BIGSERIAL PRIMARY KEY,
  ts             TIMESTAMPTZ NOT NULL DEFAULT now(),
  room_id        TEXT NOT NULL REFERENCES rooms(id),
  type           TEXT NOT NULL CHECK (type IN ('door_open','empty_ac','high_delta','info')),
  severity       TEXT NOT NULL CHECK (severity IN ('info','warning','critical')),
  message        TEXT NOT NULL,
  source         TEXT NOT NULL CHECK (source IN ('simulation','ttn')),
  notified       BOOLEAN NOT NULL DEFAULT false,
  notified_at    TIMESTAMPTZ,
  notify_status  TEXT NOT NULL DEFAULT 'none' CHECK (notify_status IN ('none','sent','simulated','error')),
  notify_detail  TEXT
);
CREATE INDEX IF NOT EXISTS alerts_ts ON alerts (ts DESC);
CREATE INDEX IF NOT EXISTS alerts_room_type_ts ON alerts (room_id, type, ts DESC);

-- Configuración global (una fila, JSON tipado desde la app)
CREATE TABLE IF NOT EXISTS settings (
  id    INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data  JSONB NOT NULL
);
