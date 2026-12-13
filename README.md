# EcoClima UNISTMO — Dashboard administrativo

Monitoreo ambiental, ocupación y eficiencia energética de aulas/laboratorios vía LoRaWAN (TTN / SenseCAP M2).
Next.js 14 (App Router) · TypeScript · Tailwind · Recharts · PostgreSQL · n8n → Telegram.

## Arranque rápido (paso a paso)

```bash
npm install
cp .env.example .env          # edita lo necesario
npm run dev                   # http://localhost:3000
```
Sin `DATABASE_URL` funciona en **modo memoria** (24 h de histórico demo; se pierde al reiniciar). El indicador "PostgreSQL" lo muestra como ámbar.

### Con PostgreSQL y n8n reales
```bash
docker compose up -d postgres n8n     # crea tablas y datos de ejemplo (db/schema.sql + db/seed.sql)
# .env → DATABASE_URL=postgres://ecoclima:ecoclima@localhost:5432/ecoclima
npm run dev
```
`schema.sql`/`seed.sql` sólo corren al crear el volumen. Para reiniciar: `docker compose down -v`.
Todo en contenedores: `docker compose --profile web up -d --build` (app en :3000).

## Estructura
```
src/app/page.tsx, layout.tsx      UI (client dashboard en components/)
src/app/api/
  telemetry/            GET  lectura actual + serie + resumen ahorro/desperdicio
  telemetry/ingest/     POST ingestión agnóstica (simulation | ttn | uplink crudo TTN v3)
  simulation/trigger/   POST escenarios: door_open | empty_ac | high_load | normal | ttn_event | auto
  alerts/test/          POST alerta de prueba real a n8n (con lecturas reales de la sala)
  alerts/summary/       POST resumen de 24 h de todas las salas a Telegram
  rooms/                GET/POST/DELETE  alta y baja de aulas (máx. 12; siempre queda al menos una)
  outdoor/              GET/POST  estación exterior global (un sensor para todas las aulas)
  overview/             GET  estado de todas las salas (score, ahorro, mapa de calor)
  export/               GET  CSV de lecturas o eventos (?type=readings|events&room=&hours=)
  events/ settings/     feed filtrable · configuración (umbrales, tarifa, n8n)
  health/               estado de simulador, TTN, PostgreSQL, n8n
src/lib/   types · sim (generador) · energy (reglas y costos) · ingest (pipeline) · db (pg + memoria) · n8n
db/        schema.sql, seed.sql          n8n/  flujo importable
```
Un solo pipeline (`lib/ingest.ts`) procesa simulación y TTN: guarda la lectura → evalúa reglas → crea alertas (cooldown 30 s por sala/tipo) → notifica a n8n.

## Sensores: aulas y estación exterior
Hay **un sensor exterior global** (`POST /api/outdoor`, `{ "temp": 34.2, "humidity": 48 }`) y **un sensor por aula** (`POST /api/telemetry/ingest`, sin `temp_out`: se toma del exterior). Si el sensor exterior real deja de reportar 30 min, o aún no existe, el clima exterior se simula. En el panel, **Agregar aula** y **Conectar sensor** muestran el payload y un `curl` listos para copiar.

## Endpoint de ingestión
`POST /api/telemetry/ingest` (si defines `INGEST_API_KEY`, envía `x-api-key` o `Authorization: Bearer`).
```json
{ "source": "ttn", "room_id": "aula-a1", "device_id": "sensecap-01",
  "temp_in": 25.4, "temp_out": 34.1, "humidity": 55,
  "presence": true, "people": 12, "door_open": true, "door_open_minutes": 6,
  "empty_minutes": 0, "ac_on": true, "rssi": -92, "snr": 7.5 }
```
También acepta directamente el **webhook de uplink de TTN v3**: lee `decoded_payload` (mismos campos que arriba, con `room_id`), `end_device_ids.device_id` y `rx_metadata[0].rssi/snr`. En TTN: *Integrations → Webhooks → Custom*, Base URL `https://TU_HOST`, Uplink message path `/api/telemetry/ingest`. Tu Payload Formatter debe devolver `room_id`, `temp_in`, `temp_out`, `presence`, `people`, `door_open`, `door_open_minutes`, `empty_minutes`, `ac_on`.

Prueba: `curl -X POST localhost:3000/api/telemetry/ingest -H 'content-type: application/json' -d '{"source":"ttn","room_id":"aula-a1","temp_in":25,"temp_out":34,"presence":true,"people":10,"door_open":false,"ac_on":true,"rssi":-95,"snr":6}'`

## Reglas y estimación (configurables en ⚙️)
| Regla | Condición | Desperdicio |
|---|---|---|
| Puerta abierta | `door_open_minutes ≥ umbral` con A/C ON | `ac_power_kw × door_leak_factor` |
| Aula vacía con A/C | sin presencia/personas, `empty_minutes ≥ umbral`, A/C ON | `ac_power_kw` |
| ΔT crítico | `temp_out − temp_in ≥ umbral` o `temp_in ≥ 28` | alerta (sin kW extra) |
| Ahorro | A/C apagado, aula vacía, puerta cerrada | `ac_power_kw` evitado |

Costo = kWh × tarifa MXN/kWh (ventana 24 h, máx. 15 min por muestra). Son **estimaciones**, no medición eléctrica. "Alertas activas" = alertas de los últimos 15 min.
En simulación automática cada tick equivale a 1 minuto simulado de puerta/vacío.

## n8n → Telegram
1. Abre n8n (`http://localhost:5678`), *Import from file* → `n8n/ecoclima-telegram-workflow.json`.
2. En el nodo **Telegram** crea la credencial con el token de @BotFather y define el chat (`TELEGRAM_CHAT_ID` en `.env`, o escríbelo en el nodo; obtén tu id con @userinfobot).
3. **Activa** el workflow (URL de producción `/webhook/ecoclima-alert`; en pruebas usa `/webhook-test/...`).
4. `N8N_WEBHOOK_URL=http://localhost:5678/webhook/ecoclima-alert` (`http://n8n:5678/...` si la app corre en docker compose).
5. En el panel pulsa **"Disparar alerta de prueba a n8n (Telegram)"**.

El cuerpo enviado incluye `event`, `alert`, `room`, `metrics`, `estimate` y `telegram_text` (HTML) ya formateado:
```
🚨 EcoClima UNISTMO — CRITICAL
📍 Aula A-1
Aula A-1 vacía 25 min con A/C encendido
🌡️ Int 24.5 °C · Ext 33.5 °C · ΔT 9.0 °C
👥 Vacía · 🚪 Puerta cerrada · ❄️ A/C ON
💸 Desperdicio estimado: 3.5 kW (≈ $9.80 MXN/h)
🛰️ Origen: Simulación · 11/12/2026, 10:27:00
```
Sin URL configurada el botón responde en **modo simulado** (no contacta nada).

## Notas
- Sin autenticación de usuarios en el panel: despliégalo tras VPN/proxy con auth antes de exponerlo.
- La simulación automática la dirige el navegador abierto (no hay worker de servidor).
