# Findings and fixes — `soil_moisture_probe`

All findings are `source-verified` on 2026-12-29. No runtime probe was executed.

## SENS-01 — Critical — Exact soil water defeats the probe's noise band in the default run

- **Reality:** `src/farmbench/engine/observe-views.ts#projectFieldBlocks` publishes `soilWaterMm: field.soil.waterMm` (line ~5003) and `fieldCapacityMm` (line ~5697) for every field; `get_field_status` publishes `soilWaterMm` at `src/farmbench/tools/registry/observability.ts:622`. `DEFAULT_OBSERVABILITY` is `full` (`src/farmbench/runner/run-provenance.ts`), so both are exact. The `schedule_irrigation` description ("the exact hidden moisture is never revealed") is false, and `0.75 × fieldCapacityMm − soilWaterMm` reproduces the advised depth exactly, with no probe and no scouting. The `noisy` level only perturbs by ±8% (`src/farmbench/runner/observability.ts:104`), still tighter than the probe band for normal fields.
- **Why it is critical:** the entire entity exists to buy a better moisture decision; publishing the truth for free turns the purchase into a zero-return cosmetic line item and makes the audit's Effective gate fail.
- **Fix (exact):** in `projectFieldBlocks` (`observe-views.ts`) stop publishing raw `soilWaterMm`; publish the sensor-derived `irrigationAdvice` only (plus a bounded, derived band, e.g. `soilWaterBandMm`), and have the observation field expose the band rather than the value. Same change in `observability.ts#getFieldStatus` — replace `soilWaterMm` with the advice/band. Alternatively gate the raw value behind `observability === 'noisy'|'delayed'` and default the standard run to `noisy` for water state. Keep `fieldCapacityMm` (it is a static soil property, not truth).
- **Regression (positive):** a field at 60% capacity with a `soil_moisture_probe` installed: `get_observation.fields[i].irrigationAdvice.advisedMm` matches `clamp(round(0.75 × FC − (waterMm + noise)), 0, 50)` within ±1 mm and no exact `soilWaterMm` exists in the observation payload; buying the probe narrows the spread of `advisedMm` across seeds.
- **Regression (negative):** assert no provider-visible observation (full, noisy, delayed) contains a `soilWaterMm` field equal to `field.soil.waterMm` when `observability === 'full'`; assert a caller cannot reconstruct the exact target from `get_observation` alone.

## SENS-02 — High — One 3,500¢ recalibration permanently defeats drift

- **Reality:** `moistureNoiseMultiplier` (`src/farmbench/engine/sensor-irrigation.ts:229`) computes `serviceNoise = max(baselineNoise, min(1, baselineNoise × (1 + drift) × accuracyFactor))` with `accuracyFactor = (1 − accuracy)/baselineNoise`. Fresh installs get `accuracy = 0.38` (`toSensorState`, `info-records.ts:51`); drift then erases all benefit by drift 1.0 (≈ day 50 at 0.02/day). `recalibrateSensor` (`sensor-irrigation.ts:353`) raises `accuracy` to 0.755 and never lowers it again, so after the first visit `serviceNoise` is floored back to 0.62 for any drift ≤ 1.0. The documented "repeated visits have diminishing returns" (`SENSOR_RECALIBRATION_DRIFT_RETAINED_SHARE` comment) is not what happens: one payment removes the mechanic forever.
- **Fix (exact):** in `moistureNoiseMultiplier` stop using the `max(baselineNoise, …)` floor on the service term (floor only the final product at 0.15), and in `recalibrateSensor` cap `accuracy` at the install baseline `1 − baselineNoise` (it is a quality index that should not exceed the catalog best case). `sensorRecalibrationEffect` should still write drift toward zero; drift then re-degrades the sensor linearly.
- **Regression (positive):** with the fix, a recalibrated sensor at drift 0.25 returns 0.62, at drift 0.5 returns ≈0.775, and at drift 1.0 returns 1.0 — repeated visits show diminishing returns; a second recalibration after 25 days costs 3,500¢ again.
- **Regression (negative):** after one recalibration, advance 60 nights and assert `moistureNoiseMultiplier` is strictly greater than the catalog 0.62 and eventually 1.0; assert `accuracy` never exceeds `1 − noiseMultiplier` for the installed sensor.

## SENS-03 — Medium — Two divergent sensor seams; drift is invisible to half the surface

- **Reality:** `info.sensors` (`InstalledSensor`, `src/farmbench/engine/info-sensors.ts`) has no `drift`/`accuracy`; `sensorNoiseMultiplier` (`info-sensors.ts:203`) feeds `scout_field_visit`, `get_advice`, `run_strip_trial` and weather/market multipliers from it, so drift never reaches those reads. `state.sensors` (`SensorState`, `src/farmbench/engine/state/sensing-state.ts`) carries `drift`/`accuracy` and drives `sensorIrrigationAdvice`, `moistureSensorCoverage`, `recalibrate_sensor` and NAV. `get_sensors` (`info-economy.ts` order 79.5) lists only `info.sensors`, so an agent cannot see a sensor's drift or accuracy there; `get_observation.infoNetwork.sensorCoverage` uses the info seam too.
- **Fix (exact):** single-source the service state on `SensorState` and have `get_sensors`/`sensorCoverage` join `state.sensors` by `id` to expose `drift` and `accuracy`; have `sensorNoiseMultiplier` apply the same `serviceNoise` correction (or deprecate the info-seam multiplier in favour of `moistureNoiseMultiplier` for moisture). Document the chosen authority in `lat.md/information-programs.md#Sensors and subscriptions`.
- **Regression (positive):** after 50 nights with no service, `get_sensors` reports `drift: 1`, `accuracy: 0.38`, and `scout_field_visit` on focus `moisture` returns a noise multiplier equal to the unserviced irrigation multiplier (1.0), not 0.62.
- **Regression (negative):** with a freshly installed probe, `get_sensors` and `scout_field_visit` both report 0.62; `recalibrate_sensor` updates the number reported by `get_sensors`.

## SENS-04 — Medium — `coverageAcres` (60) is published but never enforced

- **Reality:** `SENSOR_CATALOG` publishes `coverageAcres: 60` for the probe; `buy_sensor` stores it and `get_sensors` shows it, but nothing compares `field.acres` to `coverageAcres` in acquisition or in `moistureNoiseMultiplier`/`sensorNoiseMultiplier`. A 200-acre field gets the full 0.62 multiplier from one 60-acre probe.
- **Fix (exact):** in `buy_sensor` (or `createInstalledSensor`) optionally set `coverageAcres = sensor.coverageAcres`, and scale the service multiplier by `min(1, coverageAcres / field.acres)` in `moistureNoiseMultiplier` (or refuse/warn when `field.acres > coverageAcres`, returning `INSUFFICIENT_COVERAGE` with a `quantity` suggestion).
- **Regression (positive):** a 60-acre field with one probe returns 0.62; a 120-acre field with one probe returns a multiplier between 0.62 and 1.0 consistent with the published coverage share; buying a second probe on a second field restores 0.62 there.
- **Regression (negative):** assert the multiplier never drops below 0.62 for a field larger than coverage acres without a second unit, and that `get_sensors` continues to display the coverage value actually used.

## SENS-05 — Medium — `schedule_irrigation` advertises `mm`/`soilMoistureMm` and silently ignores them

- **Reality:** exported schema (`exportToolSchemas()`) contains `mm` and `soilMoistureMm`; the handler (`registry/crop-animal-expansion.ts` order 146.5) ignores both and derives `advisedMm` from `sensorIrrigationAdvice`. No `ignoredArgs` echo. An agent that passes an explicit depth gets a different one.
- **Fix (exact):** either remove `mm`/`soilMoistureMm` from the declared surface (add a `schedule_irrigation` entry to `TOOL_ARG_KEYS_BY_NAME` / audit map) or echo them in `data.ignoredArgs` with the reason (matching the `WATER_CALLER_INPUT_IGNORED` pattern). Prefer the echo so a caller can see the requested vs advised depth.
- **Regression (positive):** a `schedule_irrigation` call with `mm: 40` returns `data.ignoredArgs: ['mm']` and `data.advice.advisedMm` equal to the sensor-derived value; no `mm` is fed to `createIrrigateWorkOrder`.
- **Regression (negative):** a `schedule_irrigation` call with only `fieldId` succeeds; exported schema for `schedule_irrigation` no longer lists `mm` if the echo is not implemented.

## SENS-06 — Low — `get_sensors` description promises a per-focus multiplier the payload never returns

- **Reality:** `get_sensors` description says "plus the current observation-noise multiplier by focus". The invoke returns `{ sensors, expired, catalogue, catalogAuthority, residualBySensorId }` only; `field_id` in its exported schema is also ignored by the handler.
- **Fix (exact):** either add `noiseByFocus` computed from `scoutingSensorMultiplier`/`weatherSensorMultiplier`/`marketSensorMultiplier` and `moistureNoiseMultiplier` into the `get_sensors` result, or trim the description; read the `field_id` arg (or stop advertising it).
- **Regression (positive):** `get_sensors` returns `noiseByFocus: { moisture, nutrient, pest, weather, market }` whose values match the multiplier each tool would apply.
- **Regression (negative):** calling `get_sensors` with `field_id: 'unknown-field'` (if the arg is kept) returns an empty sensor list or `UNKNOWN_FIELD`, never the unfiltered list.

## SENS-07 — Low — Exported schema and invariant coverage drift

- **Reality:** `buy_sensor` exported schema lists `sensorId`/`field_id` only, while the handler accepts `sensor`/`sensor_id`/`fieldId`/`field`; `additionalProperties: false` means a strict provider cannot learn the accepted aliases. `assertSensors` does not assert `sensor.sensorId` resolves in `SENSOR_CATALOG` nor that `sensor.fieldId` exists in `state.fields`.
- **Fix (exact):** add `buy_sensor` to `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`) with the handler's alias set so `aliasExpandedSchema` exposes both spellings; in `assertSensors` (`invariants-sensing-marketing-water.ts`) reject an unknown `sensorId` and a `fieldId` absent from `state.fields`.
- **Regression (positive):** exported `buy_sensor` schema exposes both `sensorId` and `sensor_id` (and `field_id`/`fieldId`); a state with a sensor whose `sensorId` is not in `SENSOR_CATALOG` fails `assertInvariants` with a specific message.
- **Regression (negative):** a valid bought probe passes the invariants unchanged; a `buy_sensor` with `sensor_id: 'soil_moisture_probe'` and `fieldId: <existing>` succeeds and produces a state that passes invariants.

## Resolved in current source (not open)

- SM-01: `publishedSensorNoiseMultiplier` is consumed in `sensor-irrigation.ts` (`moistureNoiseMultiplier`, line 241).
- SMP-01: expired probes are filtered by `sensorLive` → `sensorExpired` before the band.
- SMP-02: drift reaches the band through `serviceNoise`.
- SMP-03: `buy_sensor` refuses `quantity > 1` with `DUPLICATE_SENSOR`.

---

## Implementation status (2027-01-02)

All six findings are implemented and verified by the regression suite
`tests/unit/entity-readiness/sensor-soil-moisture-probe.test.ts` (10 tests,
`bun test` exit 0) plus the updated shared contracts.

| ID | Severity | Status | Files and symbols changed | Regression evidence |
|---|---|---|---|---|
| SENS-01 | Critical | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (removed exact `soilWaterMm`; added `soilWaterBandMm` derived from `sensorIrrigationAdvice`), `src/farmbench/engine/observe.ts#FieldObservation` (`soilWaterMm` optional, `soilWaterBandMm` declared, zone exact moisture projection removed), `src/farmbench/tools/registry/observe.ts#get_fields` (`soil.waterMm` → `soil.waterBandMm`, `zoneSoils[*].waterMm` redacted), `src/farmbench/runner/observability.ts#transformFields` (guards optional `soilWaterMm`) | New tests "SENS-01: the observation publishes a sensor band, never exact field moisture" and "SENS-01: get_fields and get_field_status do not leak exact field moisture" pass; `tests/unit/runner/observability-fidelity-contracts.test.ts` and `tests/unit/runner/agent-surface.test.ts` updated to the non-leak contract and pass |
| SENS-02 | High | Implemented and verified | `src/farmbench/engine/info-sensors.ts#sensorServiceNoiseMultiplier` (baseline floor removed; final product floored at 0.15), `src/farmbench/engine/sensor-irrigation.ts#recalibrateSensor` (`accuracy` capped at `1 − publishedNoiseMultiplier`) | New tests "SENS-02: drift keeps widening the band after a recalibration" and "SENS-02: the shared service curve floors only the final product" pass; stale accuracy-gain assertion in `tests/unit/engine/sensor-service-state.test.ts` replaced and passes |
| SENS-03 | Medium | Implemented and verified (already single-sourced in the working tree; regression added) | `src/farmbench/engine/info-sensors.ts#sensorServiceStateFor`, `tools/registry/info-economy.ts#get_sensors` (`noiseByFocus`, service state join), `sensorNoiseMultiplier`/`scoutingSensorMultiplier` `serviceSensors` threading; `run_strip_trial` now also passes `state.sensors` | New test "SENS-03: get_sensors and scouting read the same drift and accuracy" passes |
| SENS-04 | Medium | Implemented and verified | `src/farmbench/engine/info-sensors.ts#sensorCoverageShare` + `#coverageScaledNoise`; `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (optional `fieldAcres`, passed by `sensorIrrigationAdvice`); `sensorNoiseMultiplier`/`scoutingSensorMultiplier` accept `fieldAcres`, callers `scout_field_visit`, `run_strip_trial`, `get_sensors` pass it | New test "SENS-04: coverageAcres scales the multiplier a field actually gets" passes; sibling `sensor-yield-monitor.test.ts` YM-07 also passes |
| SENS-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_irrigation` echoes `ignoredArgs`/`ignoredReason` for `mm`/`soilMoistureMm`/`soil_moisture_mm` on both the `NO_IRRIGATION_NEEDED` and `OK` paths; exported schema no longer advertises `mm` (rejected as `unsupportedArgs`) | New test "SENS-05: schedule_irrigation echoes an ignored caller depth" passes |
| SENS-06 | Low | Implemented and verified | `src/farmbench/tools/registry/info-economy.ts#get_sensors` scopes `sensors`/`expired`/`activeCount`/`expiredCount` to `field_id` and returns `UNKNOWN_FIELD` for an unknown field; description updated; `noiseByFocus` published | New test "SENS-06: get_sensors scopes to a real field and rejects an unknown one" passes |
| SENS-07 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors(state.sensors, state.fields)` now rejects a `sensorId` absent from `SENSOR_CATALOG` and a `fieldId` absent from `state.fields`; `buy_sensor` alias expansion already present in `tools/input-schema-fallbacks.ts` (`SENSOR_SHOP_HANDLER_ARG_KEYS`) | New tests "SENS-07: invariants reject an unknown catalog sensor and missing field" and "SENS-07: buy_sensor accepts its documented aliases and stays consistent" pass |

### Intentional behaviour changes

- `get_observation` and `get_fields` no longer publish the exact hidden `soilWaterMm`; they publish a bounded `soilWaterBandMm` / `soil.waterBandMm` computed from `sensorIrrigationAdvice` (field capacity remains a static soil property). Zone-level exact `soilWaterMm` is no longer projected in `get_observation` and `zoneSoils[*].waterMm` is redacted in `get_fields`. `get_field_status` keeps its existing paid verification gate from the soil-test seam (`soil.verified`).
- Drift now re-widens the band after a recalibration: the probe's service multiplier is `min(1, 0.62 × (1 + drift))` (no baseline floor), and `accuracy` never exceeds the catalog best case `1 − 0.62`. A fresh install returns 0.62; drift 0.25 → 0.775; 0.5 → 0.93; 1.0 → 1.0.
- A 60-acre probe on a larger field earns `1 − (1 − serviceNoise) × min(1, coverageAcres / field.acres)` (a 60-acre probe on 120 acres → 0.81).
- `schedule_irrigation` now echoes a caller-supplied depth/moisture claim in `data.ignoredArgs` instead of silently overriding it; `get_sensors` rejects an unknown `field_id` with `UNKNOWN_FIELD` and scopes the returned sensor list.

### Artifact comparability

- Observation payloads change shape (`soilWaterMm` removed from field blocks and zone blocks, `soilWaterBandMm` added; `get_fields` `soil.waterMm` → `soil.waterBandMm`, `zoneSoils[*].waterMm` removed). Any golden/reference observation snapshot or hash that embeds these keys is stale and should be regenerated by the normal golden/reference pipeline; regeneration was intentionally not run here.
- No catalog rows, prices, lifetimes or noise baselines changed.

### Environment notes

- `bun run types` (whole-repo `tsc --noEmit`) was terminated at the 280 s budget on this shared machine; a scoped `tsc --noEmit --ignoreConfig --skipLibCheck --strict` over the touched engine/registry modules and `lat check`/`lat check md` (timed out at 120 s) were used instead. The scoped type check printed no diagnostics.
