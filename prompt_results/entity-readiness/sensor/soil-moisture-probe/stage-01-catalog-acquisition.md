# Stage 1 — Catalog identity and acquisition

Verifies the catalog row, price authority and provider-visible tools.

| Claim | Evidence | Class |
|---|---|---|
| Row exists | `engine/info-sensors.ts# SENSOR_CATALOG:47-58` (`soil_moisture_probe`, `soil_probe`, 24,000¢, 60 acres, 1,460d, 0.62) | source-verified |
| Exposed by `get_sensors` | `tools/registry/info-economy.ts#get_sensors:378-403` returns `catalogue: SENSOR_CATALOG` | source-verified |
| Buy tool complete schema | `#buy_sensor:255-377` aliases `sensorId`/`sensor`/`sensor_id`, quantity 1–10, `MAX_SENSORS`, cash check | source-verified |
| No caller-forged id/price | `sensorDefinition` lookup; `costCents = sensor.costCents × quantity` (`:320`) | source-verified |
| Catalog authority is TS constant | no JSON/provenance seam — SM-03 | source-verified |

**Trace:** `SENSOR_CATALOG` → `buy_sensor` → `createInstalledSensor` → `payCash('equipment')` → `info.sensors[]` + `state.sensors[]` → `get_sensors`.
**Verdict:** PASS with SM-03.
