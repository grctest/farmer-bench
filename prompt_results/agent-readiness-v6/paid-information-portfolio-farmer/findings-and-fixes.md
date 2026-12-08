# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## F110-01 - High - source-verified

**File/symbol:** [[src/farmbench/engine/strip-trials.ts#settleStripTrialsNight]] and [[src/farmbench/engine/info-network.ts#adviceObservation]]; downstream consumers of `state.stripTrials[].varietyId`.

**Why:** The purchased information edge has no settled payoff. Sensor/subscription fidelity and advice quality only narrow the published error band of `get_advice` (`info-advice.ts:558-567`). Strip-trial Night settlement writes `recommendedVarietyId`/`decisionAnnualMeanDifference` (`strip-trials.ts:345-354`) and mirrors `varietyId` onto `state.stripTrials` (`strip-trials.ts:368-381`), but the only readers of that field are invariants (`invariants-sensing-marketing-water.ts:233`) and the read-only value-of-information tool (`info-value.ts:134,182`). No planting, seed-purchase or marketing handler consumes the recommendation or the confidence interval, so the economic loop cannot be shown to repay its cost.

**Re-verified:** `strip-trials.ts:345-354,368-381` and `scoring`/`invariants` readers (source-verified). `get_trial_results` does publish the pooled estimate with its 80% CI (`info-economy.ts:1045-1052`), and `plant_field` accepts a caller `variety` (`registry-work-order-planting.ts:693-735`), so an agent can act on the recommendation manually; the finding stands because no system path prices the advice into a decision, and the value-of-information readout remains read-only.

**Exact fix:** Add a decision consumer in `tools/registry-work-order-planting.ts` (variety selection) and/or the marketing-plan/sale path: when a trial is `complete` with `confidence === 'high'` and the CI excludes zero, default the requested variety to `recommendedVarietyId` (overridable by the caller) and surface the CI in the quote. For advice, let `record_marketing_plan` read the latest fresh advice `value ± errorBand` to seed `targetPriceCentsPerUnit`, and let `sell_spot`/contract pricing clamp to that band. Keep truth hidden: consume only the published band.

**Improved fix:** Gate the variety default on seed inventory: only default to `recommendedVarietyId` when the farm holds a seed lot of that variety (`varietyIdFromSeedProductId`, `catalog/varieties.ts:63-69`), otherwise keep the caller's variety and return an `enablingTool` pointer to buy the seed. For the marketing target, require a fresh advice read (`infoNotExpired`) and never overwrite an explicit caller target silently - echo the applied band in the result. Regression to add: a high-confidence trial recommending a variety with no seed on hand must not change the planted variety.

**Positive regression:** A high-confidence trial whose CI excludes zero changes the default planted variety; a fresh, low-band price advice changes the default marketing target. **Negative regression:** Without a completed trial or fresh advice, planting and marketing defaults are unchanged, and a low-confidence/wide-CI trial changes nothing.

## F110-02 - Medium - source-verified

**File/symbol:** [[src/farmbench/engine/info-sensors.ts#sensorResidualCents]] and [[src/farmbench/engine/scoring.ts#computeNav]] (`sensorCapitalCents`).

**Why:** Residual NAV is keyed by the installed record's `kind`, not its `sensorId`. `createInstalledSensor` stores `kind: sensor.kind` (`info-sensors.ts:144`). A `yield_monitor` has catalog `kind: 'field_sensor'` (`info-sensors.ts:60-70`), so `sensorResidualCents('field_sensor')` returns the 18,000c rain-gauge cost instead of its 42,000c purchase cost; a `market_terminal` (kind `market_terminal`) has no mapping and returns 0. The purchase can never mint NAV (residual <= cost), but information cost does not fully reconcile with NAV and a whole class of hardware is valued at zero.

**Re-verified:** `scoring.ts:234-237` still calls `sensorResidualCents(sensor.kind)`; the kind->catalog map is `info-sensors.ts:254-266`; `createInstalledSensor` stores both `kind` (`:144`) and the actual `costCents` (`:151`) (source-verified). The `get_sensors` readout already reports residual per `sensorId` from the catalog (`info-economy.ts:431-442`), so observation and NAV disagree for the same hardware.

**Exact fix:** Key the residual on `sensorId` (or store `catalogId` on `InstalledSensor`) and map each catalog id to its own `costCents`; add `market_terminal` to the map. Cap at purchase cost.

**Improved fix:** `InstalledSensor.costCents` is already persisted - pass the installed record to the residual helper and return `min(record.costCents, sensorDefinition(record.sensorId).costCents)`. That fixes every catalog entry without maintaining a second kind table, and a sensor bought at a future discount can never be valued above what was paid. Add a table-driven regression over `SENSOR_CATALOG` asserting NAV residual equals the catalog cost for each sensor.

**Positive regression:** After buying a yield monitor, `sensors` NAV increases by its catalog cost (haircut-adjusted in forced basis). **Negative regression:** Residual never exceeds the amount actually paid; buying and immediately selling cannot increase total NAV.

## F110-03 - Low - source-verified

**File/symbol:** `get_sensors` handler (`info-economy.ts:409-446`).

**Why:** The tool description promises "the current observation-noise multiplier by focus", but the returned data has only `sensors`, `expired`, `catalogue`, `catalogAuthority` and `residualBySensorId` - no per-focus multiplier. An agent cannot see the effective noise reduction it paid for without recomputing it.

**Re-verified:** `info-economy.ts:409-446` (source-verified) - the description at `:417` still promises per-focus multipliers while the returned keys at `:424-443` do not include them. The fix target and helper names (`scoutingSensorMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier`) all exist at `info-sensors.ts:219-247`.

**Exact fix:** Add `noiseByFocus` computed with `scoutingSensorMultiplier` for each of pest/weed/nutrient/moisture/stand, plus `weatherSensorMultiplier` and `marketSensorMultiplier`, using the current date.

**Positive regression:** `get_sensors` after installing a weather station reports `weather < 1` and `moisture < 1`. **Negative regression:** With no sensors, every reported multiplier is 1.

## New findings (enhancement pass)

None. The enhancement pass found no additional material defect in the assigned area that the original three findings do not cover.

## Enhancement pass summary

- F110-01: **Confirmed** (High) - the trial recommendation and advice band still have no system decision consumer; agent-manual use through `plant_field` is possible but not priced.
- F110-02: **Confirmed** (Medium) - NAV residual keyed by `kind`; improved fix uses the already-persisted `InstalledSensor.costCents`.
- F110-03: **Confirmed** (Low) - `get_sensors` still omits the promised per-focus noise multipliers.
- Invalidated: none. New: none.
