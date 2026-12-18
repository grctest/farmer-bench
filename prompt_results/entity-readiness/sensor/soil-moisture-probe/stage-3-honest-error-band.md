# Stage 3: Honest error band

Verdict: **Partial** — the advice band is honestly derived from published accuracy (F-01 High and F-02 Medium are external/fidelity defects, not arithmetic defects). All evidence **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Evidence | Exact symbol / line | Class |
|---|---|---|---|
| Published band reaches advice | `moistureNoiseMultiplier` reads `publishedSensorNoiseMultiplier(sensor.sensorId)` (= `0.62` for the probe) and floors service noise at the catalog baseline. Advice noise = `0.62` for a fresh probe; `12 * 0.62 = 7.44` mm error bound. | `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` :189–236 (authority at :215); `info-sensors.ts#publishedSensorNoiseMultiplier` :101–105; `#sensorIrrigationAdvice` :239–268 | source-verified |
| Band never derived from hidden draw | Error is `(draw*2−1) * BASE_MOISTURE_ERROR_MM * noise`; the `draw` is a seeded uniform on the `sensors` stream, not `field.soil.waterMm`; only `observedMoistureMm` (published) is produced. | `sensor-irrigation.ts#sensorIrrigationAdvice` :246–267; `BASE_MOISTURE_ERROR_MM = 12` :43 | source-verified |
| Field scope / expiry / outage | Only active sensors of kind `soil_probe`/`soil_moisture`/`weather_station` matching the field count; `sensorExpired` skips expired units; an `outageUntil*` window skips the unit. | `sensor-irrigation.ts#moistureNoiseMultiplier` :195–214, `#sensorExpired` :177–186 | source-verified |
| Drift widens the band | Nightly `advanceSensorDriftNight` accrues `SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02` once/day; `serviceNoise = max(baseline, min(1, baseline*(1+drift)*accuracyFactor))`. | `sensor-irrigation.ts#advanceSensorDriftNight` :101–155, `#accrueSensorDrift` :78–87, drift read :220–232; Night caller `machinery-system.ts` :682 | source-verified |
| Priced recovery | `recalibrate_sensor` charges `SENSOR_RECALIBRATION_COST_CENTS = 3_500`, writes drift down and accuracy up through `sensorRecalibrationAction`; refusing expired/inactive/unsupported. | `sensor-irrigation.ts#recalibrateSensor` :326–400, `#sensorRecalibrationAction` :420–440; `tools/registry/machinery-repair.ts#recalibrate_sensor` :649–733 | source-verified |
| Caller accuracy cannot mint fidelity | `accuracyFactor` floors at `0.15` and `serviceNoise` floors at `baselineNoise`, so no caller-set accuracy can narrow the band below the catalog `0.62`. | `sensor-irrigation.ts#moistureNoiseMultiplier` :224–233 | source-verified |
| Combo with subscriptions | Scouting combines `sensorNoiseMultiplier` × `scoutingSubscriptionMultiplier` floored at `0.15`. | `info-economy.ts#scout_field_visit` :679–697 | source-verified |
| **Free exact truth (defect)** | `get_fields` publishes `soil.waterMm` verbatim; `get_observation` publishes `field.soil.waterMm` via `projectFieldBlocks`. The paid band therefore has no information advantage. | `tools/registry/observe.ts#get_fields` :398; `engine/observe-views.ts#projectFieldBlocks` :3340, used :4529; `tools/registry/observe.ts#get_observation` :313–362 | source-verified |
| **Fidelity inconsistency (defect)** | Scouting/weather/market reads use `info-sensors.ts#sensorNoiseMultiplier`, which ignores drift and accuracy; only irrigation advice is drift-aware. | `info-sensors.ts#sensorNoiseMultiplier` :203–220; callers `info-economy.ts:679/:982`, `observe.ts:540`, `info-advice.ts:547`, `field-work.ts:848` | source-verified |

## Complete trace

- **Public actions & schemas:** `buy_sensor` installs; `get_sensors` (read) publishes the catalog band and installed/expired units; `schedule_irrigation` returns `advice.noiseMultiplier`/`confidencePct`; `recalibrate_sensor` (`sensorId`/`sensor_id`) is the priced recovery, order 46.75, domain `observe`, phase `M/A/E` with a closed schema. `get_fields`/`get_observation` are free, phase `'*'`, read-only.
- **Registration / availability:** single entries each; `recalibrate_sensor` lives in `repairToolEntries` → `machinery.ts#machineryToolEntries` :1608 → `TOOL_REGISTRY`.
- **Handlers:** `get_sensors` → `activeSensors(info.sensors, current)`; `schedule_irrigation` → `sensorIrrigationAdvice(field, state.sensors, current, seed)`; `recalibrate_sensor` → `sensorRecalibrationAction(...).recalibrate`.
- **Engine mutations:** advice is pure; drift writes `state.sensors[].drift`, `lastDriftYearIndex`, `lastDriftDay` and posts a `SENSOR_DRIFT_DUE` notice with `enablingTool: recalibrate_sensor`; recalibration posts a `repairs`/`cash` ledger pair.
- **Scheduler / Night caller:** `machinery-system.ts#runMachineryNight` calls `advanceSensorDriftNight` on every Night tick (`:682`); drift stamped once/day prevents stacking.
- **Persisted state & invariants:** drift clamped to `[0,1]` (`accrueSensorDrift`), accuracy clamped to `[0,1]` (`clampUnit`), noise floored at `0.15`; expiry mirrored from install date; invariants bound the sensing seam.
- **Observation / alert:** exact moisture is *over*-published by `get_fields`/`get_observation` (F-01); the drift notice names the sensor id and enabling tool (actionable recovery). `get_sensors` does **not** expose drift/accuracy and does **not** return the advertised by-focus multiplier (F-03).
- **Ledger / NAV:** recalibration debits `repairs` 3,500c and credits `cash`; advice itself posts nothing.
- **Rejection codes:** `recalibrate_sensor` emits `NOT_FOUND`, `PRECONDITION_FAILED`, `INSUFFICIENT_CASH` (all registered).

## Resolved since prior audit

- **SM-01** — `publishedSensorNoiseMultiplier` is consumed by `moistureNoiseMultiplier` at `sensor-irrigation.ts:215`, so the published `0.62` band reaches advice. Confirmed live.
- **SMP-01** — expired probes are skipped in the band (`sensorExpired` at :205) and in NAV (`scoring.ts:378`). Historically open, now resolved.
- **SMP-02** — drift reaches the band via :220–232 and accrues nightly via `machinery-system.ts:682`; recalibration writes it back down. Historically open, now resolved.

## Open findings touching this stage

- **F-01 (High)** — free exact soil moisture makes the paid band moot and violates the "never published" contract.
- **F-02 (Medium)** — drift/recalibration fidelity is not applied to scouting/weather/market reads.
- **F-03 (Low)** — `get_sensors` over-advertises and hides drift/accuracy.
