# Stage 3 — Honest error band

Verdict: **Partial**. Evidence class: **source-verified**. Frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days — recorded, not executed.

Claim: `sensorNoiseMultiplier` derives the field-sensor band from published accuracy and `sensorKindsForFocus` confirms the gauge covers pest, weed and stand scouting but not moisture or weather truth.

## Complete trace

| Link | Exact source | Current behavior | Evidence class |
|---|---|---|---|
| Catalog band | `info-sensors.ts#SENSOR_CATALOG` (`:34-95`, `rain_gauge` `:35-46`) | Published `noiseMultiplier: 0.72`; nothing in the tool surface accepts a caller-supplied multiplier (`buy_sensor` reads none; `subscribe` explicitly rejects `noiseMultiplier` at `info-economy.ts:477-489`). | source-verified |
| Multiplier helper | `#sensorNoiseMultiplier` (`:203-220`) | Multiplies active sensors of the requested kinds for the field, de-dupes by `sensorId:fieldId`, clamps to 0.15–1. One gauge contributes exactly 0.72. | source-verified |
| Published-baseline helper | `#publishedSensorNoiseMultiplier` (`:101-105`) | Catalog lookup by `sensorId`; consumed by `sensor-irrigation.ts#moistureNoiseMultiplier` (`:215-235`) and `#recalibrateSensor` (`:352-354`). The old separate 0.92 constant is absent. | source-verified |
| Focus map | `#sensorKindsForFocus` (`:223-234`) | `pest/weed/stand → ['field_sensor']` (gauge included); `nutrient → ['soil_probe']`; **`moisture → ['weather_station','soil_probe','field_sensor']` (gauge included)**; weather truth uses `weather_station` only via `#weatherSensorMultiplier` (`:252-257`). | source-verified |
| Second moisture authority | `info-economy.ts#scout_field_visit` (`:679-688`) | Inline map: `moisture → ['weather_station','soil_probe']` — **excludes** `field_sensor`; pest/weed/stand → `['field_sensor']`. | source-verified |
| Third moisture authority | `sensor-irrigation.ts#moistureNoiseMultiplier` (`:189-236`) | Accepts public `SensorState[]`; includes kinds `soil_probe`, `soil_moisture`, `weather_station`. `info-records.ts#toSensorState` (`:28-55`) files `rain_gauge` as public kind **`soil_moisture`**, so the gauge **is** counted in irrigation advice using the published 0.72 baseline. | source-verified |
| Live reach of focus map | `src/farmbench/tools/registry/field-work.ts:848-859` | Only live caller of `scoutingSensorMultiplier` is `pest` epidemiology advice; `sensorKindsForFocus('moisture')` has no live caller, so its divergence is latent rather than observed. | source-verified |
| Drift / recalibration | `sensor-irrigation.ts#advanceSensorDriftNight` (`:101-155`, called by `src/farmbench/engine/machinery-system.ts:682`), `#recalibrateSensor` (`:326-...`) | Night drift and paid recalibration mutate only `state.sensors` (public mirror). The scouting path reads `info.sensors` (`InstalledSensor.noiseMultiplier`), which stays the static 0.72. Same device exposes two fidelity curves. | source-verified |
| No hidden truth | `#sensorIrrigationAdvice` (`:239-268`); `scouting.ts#scoutingObservation` (via `info-economy.ts:698-705`); `observe.ts#ADVISORY_PROJECTION_BASIS` (`:889`, used at `:4124`) | Noisy observed value and published error band; scouting record omits engine truth; info observation slice is labelled advisory with `settlementInput: false`. | source-verified |
| Registration / availability | `registry.ts#TOOL_REGISTRY` (`:844`), `providerVisibleTools` (`:968`), `availableToolsForState` (`:1054`) | `get_sensors` (order 79.5, observe, `'*'`), `scout_field_visit` (81), `schedule_irrigation` (crop-animal-expansion `'M/A/E'`) are single, provider-visible entries. | source-verified |
| Observation / alert | `get_sensors` (`:436-462`) | Advertises "the current observation-noise multiplier by focus" but returns only `sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId` — no per-focus field. → F-02. | source-verified |
| Ledger / NAV | None; band helpers are pure reads. | No settlement from a band. | source-verified |

## Evidence / gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Partial | `get_sensors` description promises a per-focus multiplier it never returns (F-02). |
| Reachable | Pass | All band-consuming tools are single, phase-appropriate, provider-visible entries. |
| Executed | Pass | Real helpers feed `createScoutingRecord` and `sensorIrrigationAdvice` with 0.72. |
| Effective | Partial | Band is honest (catalog-derived, clamped, no truth leak), but three authorities disagree on moisture scope and two on drift (F-01, F-04). |
| Observable / recoverable | Partial | `sensorMultiplier` and `subscriptionMultiplier` are returned by `scout_field_visit` (`:780-784`), but the advertised per-focus `get_sensors` field is absent (F-02). |
| Settled / durable | Pass | Bands never write settlement state. |
| Repeatable / economical | Technical pass; economics not established | Static and drifting curves are deterministic; no 365-day run. |
