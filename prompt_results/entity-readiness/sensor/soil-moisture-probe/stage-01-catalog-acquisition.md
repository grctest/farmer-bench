# Stage 1 — Catalog identity and acquisition (`soil_moisture_probe`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Catalog row | id, name, kind `soil_probe`, 24,000¢, 1.5 h, 60 acres, 1,460 days, noise 0.62 | `engine/info-sensors.ts#SENSOR_CATALOG:48–58` |
| Discovery | `get_sensors` returns `catalogue: SENSOR_CATALOG` plus installs | `tools/registry/info-economy.ts:381–402` |
| Purchase | `buy_sensor` resolves id via `sensorDefinition` and returns catalog list on `UNKNOWN_ID` | `info-economy.ts:267–280` |
| Caller proof | price, lifetime and noise come from the catalog; no price argument is read | `info-economy.ts:320–373` |
| Quantity bound | 1–10 with `VALIDATION_ERROR` outside | `info-economy.ts:281–288` |
| Cash/hours | `INSUFFICIENT_FUNDS`, `ownerHoursError`, `LIMIT_REACHED` guards precede posting | `info-economy.ts:312–335` |

## Complete trace

- **Tool/schema**: `buy_sensor { sensorId|sensor|sensor_id, fieldId|field|field_id, quantity? }`; `get_sensors {}` read-only.
- **Registration/availability**: `infoEconomyToolEntries` orders 79/79.5, domain `observe`, phase `*`.
- **Handler → engine**: catalog lookup, field validation, `payCash`, `createInstalledSensor`, `toSensorState`.
- **Scheduler/Night**: none at purchase; expiry evaluated by `activeSensors` against current date.
- **Persisted state/invariants**: info sensors and public `state.sensors`, bounded by `MAX_SENSORS`.
- **Observation/alert**: OK returns cost, owner hours, noise multiplier and installed ids.
- **Ledger/NAV settlement**: cash posted once; residual value counted at or below cost (`sensorResidualCents`).
- **Evidence limitation**: no dispatcher probe; catalog values are a direct read, not runtime observation.

All gates pass.
