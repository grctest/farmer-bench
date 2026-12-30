# Stage 3 — Honest error band

Evidence class: `source-verified`; the noise multipliers below are source-derived arithmetic from the pure `moistureNoiseMultiplier` function (no dispatcher probe).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `sensorIrrigationAdvice` publishes `noiseMultiplier` and `confidencePct`; schema carries no accuracy override | source-verified |
| Reachable | PASS | advice derived on every `get_observation` field block and every `schedule_irrigation` call | source-verified |
| Executed | PASS | band comes from catalog accuracy + persisted drift/accuracy, never from the moisture draw | source-verified |
| Effective | FAIL | `get_observation` / `get_field_status` publish exact `soilWaterMm`, so the band is bypassed in the default run | source-verified |
| Observable | PARTIAL | drift visible through `irrigationAdvice.noiseMultiplier` and `SENSOR_DRIFT_DUE` notice; not in `get_sensors` | source-verified |
| Settled and durable | PASS | drift/accuracy persist on `state.sensors`; no NAV/ledger effect from the band | source-verified |
| Repeatable and economical | FAIL | one 3,500¢ recalibration permanently locks the best case | source-verified |

## Trace

- **Band authority** — `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (line 229) calls `publishedSensorNoiseMultiplier(sensor.sensorId)` (`src/farmbench/engine/info-sensors.ts:101`), which reads the same `SENSOR_CATALOG` row that `buy_sensor` debits. A sensor id absent from the catalog is neutral (skipped), never trusted from a caller field.
- **Liveness** — `sensorLive` requires `active === true`, kind ∈ {`soil_probe`, `soil_moisture`, `weather_station`}, not `sensorExpired` (mirrored expiry or `sensorCatalogExpiry` fallback), and not inside an outage window. Expired probes therefore leave the band (SMP-01 resolved).
- **Published-accuracy formula**
  - `baselineNoise = clampUnit(published)` (0.62 for the probe);
  - `accuracy` is a quality index (1 = perfect), seeded at install as `1 − 0.62 = 0.38` by `toSensorState` (`src/farmbench/tools/registry/info-records.ts:51`);
  - `accuracyFactor = clamp((1 − accuracy) / baselineNoise, 0.15, 1)`;
  - `serviceNoise = max(baselineNoise, min(1, baselineNoise × (1 + drift) × accuracyFactor))`;
  - field multiplier = ∏ serviceNoise, clamped to `[0.15, 1]`.
- **Advice draw** — `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`: draws `uniform(seed, 'sensors', day, rngPhaseCoordinate(yearIndex, 'morning', 'moisture', fieldId), 0)`; `errorMm = (draw × 2 − 1) × BASE_MOISTURE_ERROR_MM(12) × noise`; `observedMoistureMm = max(0, field.soil.waterMm + errorMm)`; `targetMm = fieldCapacityMm × 0.75`; `advisedMm = clamp(round(target − observed), 0, 50)`. The reported `noiseMultiplier`/`confidencePct = round((1−noise)×100)` depend only on published accuracy and persisted state, never on the draw or hidden moisture. This part is honest.
- **Drift generation** — `SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02`; `advanceSensorDriftNight` (`sensor-irrigation.ts:106`) runs from the Night machinery pass at `src/farmbench/engine/machinery-system.ts:734` (system created in `src/farmbench/engine/systems.ts`). It stamps `lastDriftYearIndex/Day` so a day cannot double-accrue and emits `SENSOR_DRIFT_DUE` with `enablingTool: 'recalibrate_sensor'`.
- **Recalibration** — `recalibrate_sensor` (`src/farmbench/tools/registry/machinery-repair.ts` order 46.75) → `sensorRecalibrationAction` → `recalibrateSensor` (`sensor-irrigation.ts:353`): charges `SENSOR_RECALIBRATION_COST_CENTS = 3_500` (repairs/cash), writes `drift = drift × 0.25`, and adds `accuracyGain = (1 − driftAfter) × 0.5` to `accuracy`.
- **Source-derived arithmetic** (pure `moistureNoiseMultiplier`, probe, field `f1`):

| State | Multiplier |
|---|---|
| Fresh install (drift 0, accuracy 0.38) | 0.62 |
| Drift 0.5, never recalibrated | 0.93 |
| Drift 1.0 (≈ day 50 after install), never recalibrated | 1.00 (benefit erased) |
| Immediately after one recalibration (drift 0.25, accuracy 0.755) | 0.62 |
| Drift 1.0 **after** one recalibration (accuracy 0.755) | 0.62 (permanent) |

  The last row is SENS-02: `accuracy` is only ever raised (never lowered by drift), and the `max(baselineNoise, …)` floor returns the multiplier to exactly the catalog 0.62 once `accuracyFactor × (1 + drift) ≤ 1`. A single paid visit therefore removes the drift mechanic for the sensor's lifetime — the documented "repeated visits have diminishing returns" never materializes after the first visit.
- **Truth leak (SENS-01)** — `projectFieldBlocks` (`src/farmbench/engine/observe-views.ts:4907`) publishes `soilWaterMm: field.soil.waterMm` (line ~5003) and `fieldCapacityMm` (line ~5697); `get_field_status` publishes `soilWaterMm` rounded to 0.1 (`src/farmbench/tools/registry/observability.ts:622`). Under the default `full` observability (`DEFAULT_OBSERVABILITY` in `src/farmbench/runner/run-provenance.ts`), those are exact. An agent can compute the same `0.75 × fieldCapacityMm − soilWaterMm` target with zero error, so the probe's 12 mm × 0.62 error band cannot change its decision. Under `noisy` observability the runner perturbs `soilWaterMm` by ±8% (`src/farmbench/runner/observability.ts:104`), still independent of and tighter than the probe band for normal field capacities. The tool description "the exact hidden moisture is never revealed" is therefore false on the default surface.

## Verdict for this stage

The advice-side band is derived honestly from published accuracy and persisted drift. The stage fails the Effective gate because the exact hidden moisture the band is supposed to protect is published free in the same observation, and it fails the economic/intent test because drift recovery is permanent after one visit.
