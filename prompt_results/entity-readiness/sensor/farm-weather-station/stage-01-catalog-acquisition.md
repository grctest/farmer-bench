# Stage 1 — Catalog identity and acquisition

Verifies the `farm_weather_station` row, price authority and provider-visible tools.

| Claim | Evidence | Class |
|---|---|---|
| Exactly one row | `engine/info-sensors.ts#SENSOR_CATALOG:71-82` (65,000¢, `weather_station`, `coverageAcres: null`, 3,650 d, 0.5) | source-verified |
| Exposed by `get_sensors` | `tools/registry/info-economy.ts#get_sensors:378-403` returns `catalogue: SENSOR_CATALOG` | source-verified |
| Buy tool complete schema | `#buy_sensor:255-377` aliases, quantity 1–10, `MAX_SENSORS`, cash and owner-hours (4 h per station) | source-verified |
| No caller-forged id/price | `sensorDefinition:102`; `costCents = sensor.costCents × quantity` (`:321`) | source-verified |
| Catalog is a TS constant | `catalog/sensors.ts#loadSensorCatalog` not consumed by these tools — WST-02 | source-verified |

**Trace:** `SENSOR_CATALOG` → `buy_sensor` → `createInstalledSensor` → `payCash('equipment')` → `get_sensors`.
**Verdict:** PASS with WST-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **catalog acquisition**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
