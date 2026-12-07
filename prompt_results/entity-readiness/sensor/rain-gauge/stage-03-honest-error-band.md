# Stage 3 — Honest error band

The band is honest (published 0.72, never the hidden draw), but the gauge's scope is wider than a
rain gauge should have: `toSensorState` maps `rain_gauge` to the public `soil_moisture` kind, and the
irrigation-advice multiplier accepts that kind. `sensorKindsForFocus('moisture')` also includes the
gauge's catalog kind `field_sensor`, so the gauge covers moisture scouting as well as pest/weed/stand.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Published multiplier | `publishedSensorNoiseMultiplier` `info-sensors.ts:101-105` | source-verified |
| Scouting focus map | `sensorKindsForFocus` `info-sensors.ts:205-216` (`pest`/`weed`/`stand`/`moisture` all include `field_sensor`) | source-verified |
| Scouting multiplier | `sensorNoiseMultiplier` `185-202`; `scoutingSensorMultiplier` `219-231` | source-verified |
| Public kind mapping | `toSensorState` `info-records.ts:29-38`: `rain_gauge` → `'soil_moisture'` | source-verified |
| Irrigation advice accepts that kind | `moistureNoiseMultiplier` `sensor-irrigation.ts:171-173` (`soil_probe | soil_moisture | weather_station`) | source-verified |
| Gauge is not recalibratable | `RECALIBRABLE_SENSOR_KINDS` `sensor-irrigation.ts:229-233` (no `field_sensor`/`soil_moisture` gauge entry; gauge kind is `field_sensor` at install) | source-verified |

## Trace

- Public action: `scout` / field pest advice (`field-work.ts:826-842`); `schedule_irrigation`.
- Handler: scouting passes `info.sensors`; irrigation passes `state.sensors`.
- Engine mutation: read-only.
- Scheduler/Night: no drift for a gauge (not in `RECALIBRABLE_SENSOR_KINDS`).
- Persisted/invariants: `SensorState.kind` must be in the union (`invariants-sensing-marketing-water.ts:95`).
- Observation/alert: scouting precision and advice confidence rise.
- Ledger/NAV: none.
- Evidence: source-verified.

## Verdict

**Partially functional.** Honest published band: pass. Scope is materially broader than the entity
description: the gauge acts as a moisture sensor for irrigation advice (RG-10, Medium).
