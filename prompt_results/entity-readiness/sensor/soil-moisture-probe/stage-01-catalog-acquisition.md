# Stage 1 — Catalog identity and acquisition

Verifies the catalog row, price authority and provider-visible tools.

| Claim | Evidence | Class |
|---|---|---|
| Exactly one row | `engine/info-sensors.ts#SENSOR_CATALOG:47-58` (`soil_moisture_probe`, `soil_probe`, 24,000¢, 60 acres, 1,460 d, 0.62) | source-verified |
| Exposed by `get_sensors` | `tools/registry/info-economy.ts#get_sensors:378-403` returns `catalogue: SENSOR_CATALOG` | source-verified |
| Buy tool complete schema | `#buy_sensor:255-377` aliases `sensorId`/`sensor`/`sensor_id`, quantity 1–10, `MAX_SENSORS`, cash and owner-hour checks | source-verified |
| No caller-forged id/price | `sensorDefinition:102` lookup; `costCents = sensor.costCents × quantity` (`:321`); caller price has no argument | source-verified |
| Catalog authority is a TS constant | `SENSOR_CATALOG` hardcoded; `catalog/sensors.ts#loadSensorCatalog` exists but is not consumed by the buy/read tools — SM-03 | source-verified |

**Trace:** `SENSOR_CATALOG` → `buy_sensor` → `createInstalledSensor` → `payCash('equipment')` → `info.sensors[]`/`state.sensors[]` → `get_sensors`.
**Verdict:** PASS with SM-03.
