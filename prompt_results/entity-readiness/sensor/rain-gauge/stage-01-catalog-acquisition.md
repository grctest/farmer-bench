# Stage 1 — Catalog identity and acquisition

Verifies the `rain_gauge` row, accuracy/price/field scope and provider-visible tools.

| Claim | Evidence | Class |
|---|---|---|
| Exactly one row | `engine/info-sensors.ts#SENSOR_CATALOG:34-46` (18,000¢, `field_sensor`, 80 acres, 1,825 d, 0.72) | source-verified |
| Exposed by `get_sensors` | `tools/registry/info-economy.ts#get_sensors:378-403` returns `catalogue: SENSOR_CATALOG` | source-verified |
| Buy tool complete schema | `#buy_sensor:255-377` aliases, quantity 1–10, `MAX_SENSORS`, cash/owner-hours | source-verified |
| No caller-forged id/price | `sensorDefinition:102`; `costCents = sensor.costCents × quantity` (`:321`) | source-verified |
| Scope from catalog | `coverageAcres: 80` forces a field assignment (`info-economy.ts:291-300`) | source-verified |

**Trace:** `SENSOR_CATALOG` → `buy_sensor` → `createInstalledSensor` → `payCash` → `get_sensors`.
**Verdict:** PASS.
