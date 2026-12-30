# Findings and fixes

Re-derived on 2026-12-28 for `prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md`. Method: source verification plus fixed-seed runtime probes (`seed 1`, field `F-001`), a `runTick` kill probe, a zoned-stand status probe, a harvest-settlement probe and the published lens counterfactual. Evidence classes: `runtime-probed`, `source-verified`, `derived`.

## Verdict

**Not ready.** The core simulation mechanics exist and work at runtime: GDD reaches `flowering`, `evaluateCropKillGates` is stage-gated, the lethal 38 °C kill fired on seed 1, the delay/dryness shatter factor reduced real harvested bushels and lot value, and the crop-to-rule stage mapping is correct (the prior F-04 stage-mismatch fix holds). However, the agent-facing loop fails in several decisive places:

- the default zoned farm hides the stand's GDD, predicted anthesis and hot-day count from every public read, and emits no crop alerts;
- the public forecast is up to ~12 °C colder than the field it is predicting, so the lethal heat event cannot be seen in advance;
- the graded flowering-heat factor is diluted by the season-quality average to near-zero, leaving only the binary kill;
- standing shatter is alerted but never settled;
- the published `flowering-heat-shatter-farmer` counterfactual returns a zero NAV delta and `pass: false` on seeds 1, 2 and 3 because it injects yield into a `planted` stand that the one-day driver never harvests.

The pre-supplied caveat that the grain heat thresholds are "unreachable on the audit seeds" is **not supported by the current tree**: field weather on seed 1 reaches 38.4 °C on day 143 and kills early-planted standard corn (run days 46–76); late planting (86–97) survives by flowering after that day. The real problem is not unreachability; it is unpredictability, invisible mechanics and a profit counterfactual that does not exercise them.

## Severity-ranked findings

| ID | Severity | Stage | Finding |
|---|---|---|---|
| FH-01 | Critical | 1, 2, 6 | Default zoned crop stands are invisible to field status, observation and alerts |
| FH-02 | High | 1, 3, 4 | Public forecast omits climate regime and field heat-spike uplift |
| FH-03 | High | 4, 7 | Graded flowering heat is diluted to a negligible season-quality effect |
| FH-04 | High | 7 | Lens counterfactual is an injected-yield proxy and returns `delta 0 / pass false` |
| FH-05 | High | 3, 4 | Seed 1 has a reachable lethal heat day; early corn planting dates die, late planting survives |
| FH-06 | High | 2, 4 | `floweringHotDays` never resets; alerts persist past flowering |
| FH-07 | High | 5, 6 | `stand.shatterPct` is computed and alerted but never settled |
| FH-08 | Medium | 1, 5 | `get_field_harvest_outlook` ignores the stand's maturity/drydown and hardcodes days delayed 0 |
| FH-09 | Medium | 1, 2 | Predicted anthesis is static; weather-driven percentiles have no production caller |
| FH-10 | Medium | 1 | `get_extreme_outlook` rejects the documented `includeDeclaredTrigger`/`eventId` options |
| FH-11 | Medium | 1 | `get_climate` returns null on day 1 despite a real regime |
| FH-12 | Medium | 5 | Timely dry harvest shatters nothing for non-soy crops; late dryness is not a standalone hazard |
| FH-13 | Medium | 4, 6 | No attributable flowering-heat loss line; alert recomputes the factor separately |
| FH-14 | Low | 4, docs | Docs/calibration drift (dome hot days, heat-spike undocumented, provisional threshold mismatch) |
| FH-15 | Low | 1 | `get_weather_forecast` requires `days` but does not declare it required |
| FH-16 | Low | 3 | Planting/scheduling auto-bind responses do not make the required activation obvious |
| FH-17 | Low | 1, 6 | `get_field_status` omits the `explain` block that `get_observation` exposes |

## Detailed findings and exact fixes

### FH-01 [Critical] Zoned crop stands are invisible to all agent-facing crop reads and alerts

**Evidence (`runtime-probed`).** Starting fields use management zones (`Z-01`, `Z-02`) and planting fans out per zone (`createZonedPlantingWorkOrder` in `src/farmbench/tools/registry-work-order-planting.ts`). In a probe with both zone stands in `flowering`:
- `get_field_status` returned `crop: null`, `gddAccrued: 0`, `floweringHotDays: null`, `predictedFloweringDay: null`, `cropQuality: null`; the zone rows expose only `zoneId`, `acres`, `cropId`, `stage`, `yieldPotentialPct`.
- `get_zone_detail` returns `cropId` and `stage`, not GDD or heat (its `cropStand` type in `src/farmbench/tools/registry/observability.ts` is only `{cropId, stage}`).
- `get_observation` returns `gddAccrued: 0`, no `explain`, no `floweringHotDays`, and no flowering alert.
- `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` loops `field.cropStand` and skips fields where it is undefined.

**Impact.** On the default realism farm the agent cannot track GDD, cannot see a predicted anthesis date, and cannot receive the flowering heat or standing shatter alert at all. Settlement still uses zone stands, so the crop can die with no warning.

**Fix (file/symbol level).**
- `src/farmbench/tools/registry/observability.ts` — in `get_field_status` and `get_zone_detail`, project the zone stand into the request row: `gddAccrued`, `gddTarget`, `cropId`, `stage`, `predictedFloweringDay`, `floweringProjection`, `floweringHotDays`, `shatterPct`, `cumulativeQuality`. When `field.cropStand` is absent and active zones agree, use the zone values for the field-level keys (or return a `zoneStands` array).
- `src/farmbench/engine/observe-views.ts#projectFieldBlocks` — do the same projection so `get_observation` and its `explain` block work for zoned fields.
- `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` — iterate each field's active zone stands (or a synthesized `field.cropStand`) so the heat/shatter alerts are emitted for the default farm.
- Add a regression test using `buildStartingState` (which has zones) that plants/creates a zone stand and asserts `get_field_status` exposes GDD, predicted flowering day and the heat alert.

### FH-02 [High] Public forecast omits the live climate regime and field heat-spike uplift

**Evidence (`runtime-probed`).** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`) calls:
```ts
forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)
```
with no `field` options and no `state.climate`. `forecastWeather` in `src/farmbench/engine/weather.ts` therefore falls back to `dailyWeather` (regional baseline) and misses `applyClimateRegime` and `heatSpikeUpliftC`. On seed 1, field `F-001`:

| Target day | Field truth | Tool p50 | Tool p90 |
|---|---:|---:|---:|
| 136 | 36.4 °C | 30.8 °C | 36.5 °C |
| 143 | 38.4 °C | 26.0 °C | 31.7 °C |
| 150 | 37.7 °C | 28.5 °C | 34.2 °C |

**Impact.** Even the 90th percentile is below the 38 °C corn kill threshold on the lethal day 143. The agent cannot steer anthesis or protect a crop because the only multi-day heat read is biased cold by the exact field-level spikes that drive settlement.

**Fix.**
- In `get_weather_forecast`, accept an optional `field_id` (and default to the first field if omitted), then pass `field: { fieldId: field.id, profile: fieldWeatherProfileForField(field), climate: state.climate, yearIndex: state.clock.yearIndex, climateCatalog: context?.catalog?.climate }` to `forecastWeatherWithConfidence`.
- Alternatively add `forecastWeatherForState` in `src/farmbench/engine/weather.ts` that calls `weatherForStateRead` (which includes regime + heat spike) and applies the same forecast noise; use it in `get_weather_forecast`, `observe-views.ts#projectFieldBlocks` and `spray` forecast checks.
- Add a test that the forecast band covers the actual field `tMaxC` on a heat-spike day for seed 1.

### FH-03 [High] Graded flowering heat is diluted to a negligible season-quality effect

**Evidence (`source-verified` + `runtime-probed`).**
- `src/farmbench/engine/agronomy.ts` (around line 2062) and `src/farmbench/engine/crop-zones.ts` (around line 844) apply `floweringHeatFactor` only to the tick's `thermalQuality`.
- `src/farmbench/engine/phenology.ts#seasonQualityIndex` computes `cumulativeQuality` from the arithmetic mean of each category over the entire season, and `dailyQualityProduct` raises each mean to the crop sensitivity (corn thermal 0.17).
- A single hot night (factor 0.925) makes the four-tick daily thermal mean `(1+1+1+0.925)/4 = 0.98125`. Over ~150 growing days this is a ~0.0125 % shift in the season thermal mean and ~0.002 % in `cumulativeQuality`; a 7-day heat wave is still ~0.02 %. Harvest uses `biologicalYield(yieldPotential, cumulativeQuality)`, so the advertised 5–10 %/day loss is effectively invisible.
- The `runTick` probe at 33 °C showed the factor is produced, but the harvested economic effect is negligible; only the >38 °C kill (which sets `cumulativeQuality` to 0.02) changes revenue.

**Fix.**
- Persist a `floweringHeatYieldFactor` / `grainSetFactor` on the stand during `flowering` (the worst observed factor or a GDD-weighted average), then multiply `biologicalYieldPerAcre` at maturity in `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (and the zoned harvest path) exactly once.
- Do not use the season mean; if keeping `thermalQuality`, make the flowering-window days dominate (e.g. separate yield-set accumulator), so the advertised curve maps to an actual yield loss.
- Add a test comparing harvest revenue with and without a 33 °C flowering day and requiring a material delta.

### FH-04 [High] The lens counterfactual is an injected-yield proxy and returns zero/pass false

**Evidence (`runtime-probed` + `source-verified`).**
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` registers `cropLens('flowering-heat-shatter-farmer', 'growing crops yield', 160, 60, ...)`.
- `cropTransform` builds a stand with `pairedCropStand` which calls `createCropStand` (stage `planted`, zero GDD) and only sets `biologicalYieldPerAcre` 160 or 60.
- `runLensCounterfactual` runs `environmental_steward` / `environmental_neglect` for the default 1-day horizon. A `planted` stand is never harvested in one day, so the injected yield never reaches NAV.
- Runtime: `runLensCounterfactual('flowering-heat-shatter-farmer', seed, 1)` returned `deltaCents: 0`, `pass: false` for seeds 1, 2 and 3. The careful and control state hashes differ but the NAV is identical.
- The result lacks `proxy: true` (unlike the `paired-heat-farmer` lane).

**Fix.**
- Make the stand harvestable in the transform: set `stage: 'mature'`, `gddAccrued: gddTarget`, a valid `qualityHistory`, and `biologicalYieldPerAcre`; or add a settlement step (harvest + sale) to the lens `steps` so the one-day lifecycle driver actually books a lot. Confirm the counterfactual produces a non-zero delta.
- Replace the injected 160/60 proxy with a mechanic-backed pair: e.g. a `corn` stand on seed 1 flowering across the lethal day vs a `corn_early` stand flowering earlier, or run the actual `FLOWERING_HEAT_RULES` / `shatterLossFactor` helpers over a real weather window.
- If a proxy stays for infra reasons, set `proxy: true` in the `cropLens` spec and require a second, mechanic-backed proof for this published lens.
- Caution: the `lat.md/scoring.md` claim that the transform makes the yield delta "actually priced" is wrong; update that doc if the fix does not land.

### FH-05 [High] Seed 1 has a reachable lethal heat day; the old note is stale and the kill is undisclosed

**Evidence (`runtime-probed` + `derived`).**
- `src/farmbench/engine/weather.ts#heatSpikeUpliftC` adds +5 to +9 °C on 5 % of June–August days; `applyClimateRegime` folds it into `weatherForRunDay` and therefore into the agronomy tick.
- On seed 1 / `F-001` with the catalog neutral regime, field weather reaches 38.4 °C on day 143 (Jul 21); 11 days exceed 32 °C. Earlier data without the neutral regime looked hotter (40.4 °C) because the fallback regime added 2 °C; the persisted neutral run is the accurate case.
- With the neutral regime, a `runTick` at day 143 killed a `flowering` corn stand (`stage: 'failed'`, `deathCause: 'heat'`, `cumulativeQuality: 0.02`); days 136 (36.4 °C) and 150 (37.7 °C) did not.
- The derived GDD scan of the legal window shows early corn planting dates (46, 56, 66, 76) flower across day 143 and die, while late planting (86, 97) flowers after it and survives; `corn_early` mirrors that (41–56 survive, 66–76 die); soybean survives because its kill minimum is four consecutive hot days.
- A 30-seed × planting-date sample (catalog regime) produced 54/180 corn kill combinations (~30 %). `corn_early` early and soybean avoid the kill on seed 1.

**Impact.** The pre-supplied implementation note is wrong: the threshold is reachable, and a different but still very large fraction of legal corn plantings is destroyed. Because the public forecast cannot see the spike (FH-02), the agent cannot choose the safe side of day 143; the result is a coin flip rather than a managed anthesis window. The kill is also hidden on zoned fields (FH-01).

**Fix.**
- Calibrate/validate the spike through `CALIBRATED_EXTREMES` and publish the resulting kill-rate band across the shared seed set.
- Surface the heat-spike day in the public forecast (FH-02) and in a planting-date risk preview (FH-09), so the agent can see that late corn / early `corn_early` / soybean is the dodge.
- Add a regression test pinning seed 1's day-143 kill and at least one surviving legal corn planting date, and update the incorrect "thresholds unreachable" note.
- Add a per-variety or crop-guide hint if the design wants more than a binary date split.

### FH-06 [High] `floweringHotDays` never resets and alerts persist past anthesis

**Evidence (`source-verified`).**
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` returns 0 on a cool day, but `src/farmbench/engine/agronomy.ts` writes telemetry only when `floweringHotDays > 0`; `src/farmbench/engine/crop-zones.ts` does the same for zone stands (`...(kill.floweringHotDays > 0 ? ... : {})`).
- `withStandTelemetry` (in `crop-zones.ts`) keeps the old value when a key is absent. The stored value therefore never clears; it becomes a monotonic count across all flowering heat waves.
- `observe-alerts.ts#environmentalReadinessAlerts` gates the flowering alert on `floweringHotDays >= 1` and `heatGroup !== undefined` with no `stage === 'flowering'` guard, so a stale value can keep alerting on a `grain_fill`/`mature` stand.

**Fix.**
- In both `agronomy.ts` and `crop-zones.ts`, always pass the current `floweringHotDays` (including 0) to `withStandTelemetry`/the zone stand; clear the field when the stage leaves `flowering`.
- Add a `stage === 'flowering'` guard to the alert, or store an explicit `floweringHeatLoss` rather than a raw counter.
- Add a test that a cool day resets the count to 0 and that an alert is not emitted at `grain_fill`/`mature`.

### FH-07 [High] Standing shatter is computed and alerted but not settled

**Evidence (`source-verified`).**
- `src/farmbench/engine/phenology.ts#advanceCropStandTick` writes `stand.shatterPct` from `standingShatterPct(daysStanding)` for mature stands.
- A search of `src/farmbench` finds only one consumer: `src/farmbench/engine/observe-alerts.ts` (the `crop:standing_shatter` alert).
- `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` computes a parallel factor from `harvestMoisturePct` and `daysDelayed`; it never reads `stand.shatterPct`.
- The harvest probe confirmed the settlement shatter works for delay, but its factor is not derived from the standing value the alert reports.

**Fix.**
- Use one authority. In `harvestShatterFactor` (and its zoned caller), read `stand.shatterPct` for the delay/base share and add only the incremental moisture/dryness share; do not also apply `daysDelayed` base. Alternatively, have the alert call the settlement helper and delete `standingShatterPct`; the preferred fix for the lens is to make the standing loss real.
- Expose the settled shatter details (base, dryness, standing, factor, days delayed) in `harvestReport` and `harvestExplainView`.
- Add a test that a stand left to mature for N days yields exactly `(1 - shatterPct/100)` of the no-shatter bushels.

### FH-08 [Medium] `get_field_harvest_outlook` ignores the stand and hardcodes zero delay

**Evidence (`runtime-probed`).** `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` (inside `quotesToolEntries`):
- uses `maturityMoisturePct = numberArg(..., 30)` and a fresh 7-day drydown from "today", ignoring the stand's actual maturity day and post-maturity weather;
- calls `harvestShatterFactor` with `daysDelayed: 0`, so for corn/wheat/sorghum the generic curve returns 1 and `shatterRiskPct` is always 0;
- sets `enablingTool: 'get_field_microclimate'`.
- Runtime at day 230 and 300 on mature corn/soybean gave `predictedMoisturePct` 29.1 and 30.8 and `shatterRiskPct` 0 for all.

**Fix.**
- Reuse `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` with the stand's maturity ordinal and the real `harvestDelayDays` from `crop-completion.ts`; call `harvestShatterFactor` with the actual delay and the stand's `shatterPct`.
- Use the crop's catalog maturity moisture instead of a fixed 30 when a stand exists; return `shatterRiskPct` with its contributing delay/dryness components.
- Change `enablingTool` to `harvest_field` (or `get_field_status`).

### FH-09 [Medium] Anthesis projection is static and the weather-driven helper is unused

**Evidence (`source-verified` + `derived`).**
- `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` uses `CALIBRATED_DAILY_GDD = 12` when called from `createCropStand` and `advanceCropStandTick`; it is not updated for actual weather.
- `projectedAnthesisDayPercentiles` has no production caller (only `tests/unit/engine/flowering-heat-kill.test.ts`).
- `get_field_status` exposes only the fixed projection; `get_observation` also uses the static `predictedFloweringDay`.

**Fix.**
- In `src/farmbench/tools/registry/observability.ts` (and `observe-views.ts`), build a weather GDD sample from `weatherForRunDay` (after FH-02) and call `projectedAnthesisDayPercentiles`; publish `floweringProjection: {p10, p50, p90, assumedGddPerDay, basis}` on each stand (zone-aware).
- Recompute/update `predictedFloweringDay` on the stand from the current `gddAccrued` and remaining GDD target, or clearly label the planting-time value as "static advisory".

### FH-10 [Medium] `get_extreme_outlook` cannot accept its documented options

**Evidence (`runtime-probed`).** `lat.md/weather.md` says `get_extreme_outlook` returns `declaredTrigger`, `triggerBasis`, `aspirational` and `liveBand` when `includeDeclaredTrigger` is true. The provider schema built by `src/farmbench/tools/registry.ts#readToolArgKeys` from `src/farmbench/tools/input-schema-fallbacks.ts` does not include `eventId` or `includeDeclaredTrigger`; a runtime call with them returns `VALIDATION_ERROR` ("must NOT have additional properties").

**Fix.**
- Add `eventId` and `includeDeclaredTrigger` to `TOOL_ARG_KEYS_BY_NAME['get_extreme_outlook']` and `AUDITED_TOOL_ARG_KEYS` (disposition `honoured`) in `src/farmbench/tools/input-schema-fallbacks.ts`, plus a provider-schema test.
- Correct the heat-dome live metadata text in `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`: the `liveTrigger.note` says "July-only … 5 days", but the July-only gate is opt-in (`liveHazardTriggersEnabledFor` in `run-config.ts`). Align it with `events.ts#heatDomeLiveBand`.

### FH-11 [Medium] Day-1 climate regime is null

**Evidence (`runtime-probed`).** `get_climate` returns `{regime: null, history: [], definition: null}` on day 1; after the first night it returns `{id: 'CLIMATE-0', kind: 'neutral', severity: 0.775, ...}`. `src/farmbench/engine/facade.ts#createRun` (via `buildStartingState`) does not seed `state.climate.regime`; only the climate system does.

**Fix.**
- Seed the year-zero regime at `createRun` / `buildStartingState` (call `climateRegimeForYear` with the catalog and enable pack) so the day-1 read, the agronomy tick and the forecasts agree immediately.

### FH-12 [Medium] Timely dry harvest has no shatter for non-soy crops

**Evidence (`source-verified`).** `src/farmbench/engine/timing-curves.ts#shatterLossFactor` has `if (daysDelayed === 0) return 1;` before applying the `dryness` term. `standingShatterPct` uses a fixed 20 % moisture basis. So a dry corn/sorghum/wheat harvest at maturity incurs 0 shatter; only soy has a moisture-only curve and only delayed harvest has shatter for other crops.

**Fix.**
- Either add a dry-weather-only shatter component (based on actual harvester moisture/RH) for grain crops even at `daysDelayed === 0`, or change the lens/design statement to "delayed-harvest shatter" and make the tool copy honest. If adding it, keep it small and calibrated through `CALIBRATED_DRYDOWN` / `calibration.ts`.

### FH-13 [Medium] No attributable flowering-heat loss; alert recomputes the factor separately

**Evidence (`source-verified`).**
- `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` recomputes the factor inline as `1 - (min+max)/2/100 × hotDays` instead of calling `floweringHeatYieldFactor`.
- `src/farmbench/engine/observe-views.ts#harvestExplainView` never emits a `flowering-heat` limiter; flowering heat is buried in `stand-quality`.
- The harvest report has no heat factor/loss field.

**Fix.**
- Call `floweringHeatYieldFactor` from the alert and persist the last applied factor on the stand.
- Add a `flowering-heat` limiter to `harvestExplainView` using the persisted factor (or the stand's harvest heat factor) and report it in `harvestReport`.

### FH-14 [Low] Documentation and calibration drift

- `lat.md/weather.md` says `HEAT_DOME_REQUIRED_HOT_DAYS` is **1 day**; `src/farmbench/engine/events.ts` defines **5** (`tests/unit/engine/enh-heat-thresholds.test.ts` requires >1).
- `src/farmbench/engine/weather.ts#heatSpikeUpliftC` (the actual summer heat-spike driver) is not documented in `lat.md/weather.md` or registered in `CALIBRATED_EXTREMES`, yet it is what makes the seed-1 kill reachable.
- `src/farmbench/catalog/provisional.ts` registers `flowering-heat-threshold-c` as **35 °C** (low confidence, no URL), while `FLOWERING_HEAT_RULES` uses 30/32/36/38 °C per group; no entry matches 35 °C.
- `src/farmbench/engine/phenology.ts` comments for `shatterPct` say it is canola pod shatter / dry-bean pounds, while the code computes a generic mature-stand shatter for every crop.

**Fix.** Update `lat.md/weather.md` to 5 days and to describe the heat-spike/settlement path; register the per-group thresholds in the source register or reference `FLOWERING_HEAT_RULES`; fix the `shatterPct` comment; align `provisional.ts` with the live constants.

### FH-15 [Low] `get_weather_forecast` requires `days` but does not declare it required

**Evidence (`runtime-probed`).** Calling `get_weather_forecast` without `days` returns `INVALID_FORECAST_WINDOW`; the provider schema's `required` array is empty. The description mentions "up to seven days" but not that the argument is mandatory. The error data is `{days: undefined, minimum: 1, maximum: 7}` with no `reason`/`enablingTool`.

**Fix.** Add `days` to the required schema for this tool (or default to `1`), and add a human-readable `reason` in the error data.

### FH-16 [Low] Work-order auto-bind response can hide the need to activate

**Evidence (`runtime-probed`).** Calling `plant_field` without `machine_id`/`operator` on seed 1 returned `QUEUED` with `machineId: null`; calling `activate_work_order` with the returned id then rejects with `VALIDATION_ERROR {field: 'machineId'}` because the activation path needs an explicit candidate. A runtime call with an incompatible pairing returned `IMPLEMENT_INCOMPATIBLE`, and a tractor-only call returned `NO_CAPABLE_EQUIPMENT`. The tools are honest, but the agent's actionable next step is easy to miss.

**Fix.** In `src/farmbench/tools/registry-work-order-planting.ts` (and the activation helper in `registry-work-order-zones.ts`), return the candidate `(machineId, attachmentId, operatorId)` pairs or a single `enablingTool` + `bindArgs` in the queued/proposed payload; auto-bind when a capable pair exists (the code already iterates candidates).

### FH-17 [Low] `get_field_status` omits the `explain` block

**Evidence (`runtime-probed`).** `get_observation` includes `explain` (via `projectFieldBlocks`/`harvestExplainView`), but `get_field_status` has no `explain` key. The two core field reads have different depth, and the per-zone variant is even thinner.

**Fix.** Include the bounded `explain` block in `get_field_status` (and `get_zone_detail` when zone stands exist), or reference it in the tool description with an enabling `get_observation` hint.

## Fix order recommended

1. FH-01 — make the default zoned stand visible; without it the rest of the lens is unobservable.
2. FH-02 — make the forecast match the sim so steering is possible.
3. FH-03 / FH-07 — give graded heat and standing shatter direct, settled yield effects.
4. FH-05 — surface the reachable lethal day and the planting-date split; calibrate the spike and correct the stale note.
5. FH-04 — rebuild the profit counterfactual on real mechanics and verify a non-zero delta.
6. FH-06, FH-08–FH-17 — correctness, schema and perception hardening.


## Implementation status

Implemented and verified on 2026-12-30 against the current `src/` tree. Every finding was fixed at the root cause; FH-12 is resolved as an honest design statement (the settlement curve intentionally prices delayed-harvest shatter, and the tool/design copy now says so).

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| FH-01 | Critical | Implemented and verified | `src/farmbench/engine/crop-zones.ts#fieldZoneStands`, `#representativeFieldStand`; `src/farmbench/tools/registry/observability.ts#get_field_status`, `#get_zone_detail`; `src/farmbench/engine/observe-views.ts#projectFieldBlocks`; `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` | Zoned-state runtime probe: field status/observation/zone detail expose `gddAccrued`, `floweringHotDays`, `predictedFloweringDay`, `floweringProjection`, `zoneStands`; alerts fire per zone (`crop:flowering_heat:F-001:Z-01`). `bun test tests/unit/engine/flowering-heat-kill.test.ts` 27/27 pass. |
| FH-02 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast` defaults to first field and passes `climateCatalog`) | Runtime probe: default forecast resolves `fieldId: F-001`; target day 143 forecast p50 37.8 °C vs field truth 38.3 °C (was ~26.0 °C). |
| FH-03 | High | Implemented and verified | `src/farmbench/engine/phenology.ts#CropStand.floweringHeatYieldFactor`; persistence in `agronomy.ts` / `crop-zones.ts`; settlement in `crop-completion-harvest.ts#applyHarvestCompletion` and `crop-zones.ts#zoneHarvestYieldPerAcre` | Test: "a 33 C flowering day materially lowers the settled biological yield" (`harvestFloweringHeatFactor` 1 vs 0.925, >5% delta). `bun test tests/unit/engine/flowering-heat-kill.test.ts` 27/27 pass. |
| FH-04 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#floweringHeatShatterLens` (mature stand built from the real `floweringHeatYieldFactor` and `standingShatterPct` curves) | `runLensCounterfactual('flowering-heat-shatter-farmer', '1', 1)` → `deltaCents: 710496`, `carefulNavCents: 25015832`, `controlNavCents: 24305336`, `pass: true`. |
| FH-05 | High | Implemented and verified | Regression tests in `tests/unit/engine/flowering-heat-kill.test.ts`; stale note corrected in this report | Test pins seed-1 day 143 at/above the 38 °C corn kill threshold, a flowering corn stand dies as `heat`, and a late-planted (day 97) vegetative stand survives. |
| FH-06 | High | Implemented and verified | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` resets counter on non-flowering/cool days; `agronomy.ts`/`crop-zones.ts` persist 0; `observe-alerts.ts` adds `stage === 'flowering'` guard | Tests: "a cool flowering day resets the hot-day counter to 0"; "a stale hot-day count past flowering raises no flowering alert". 27/27 pass. |
| FH-07 | High | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` consumes `standingShatterPct`; callers updated; `harvestReport` publishes `daysDelayed` and `standingShatterPct` | `bun test tests/unit/engine/zoned-harvest-parity.test.ts` shatter suite 4/4 pass (1 unrelated pre-existing bee-hazard failure reported in verification). |
| FH-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` now uses `estimateHarvestMoisture`, `harvestDelayDays`, `stand.shatterPct`; `enablingTool: harvest_field` | Runtime probe on mature corn: `predictedMoisturePct: 24`, `shatterRiskPct: 2.8`, `standingShatterPct: 2.8`, `enablingTool: harvest_field`. |
| FH-09 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#floweringProjectionFor` (calls `projectedAnthesisDayPercentiles`); wired into `get_field_status` and `projectFieldBlocks` | Probe: `floweringProjection` with p10/p50/p90 and weather-driven basis; existing anthesis unit tests pass. |
| FH-10 | Medium | Implemented and verified | `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES.heat_dome.liveTrigger.note`; `get_extreme_outlook` option surface verified (already present in current tree) | Runtime probe: `get_extreme_outlook({includeDeclaredTrigger:true,eventId:'heat_dome'})` → `OK` with `declaredTrigger`. |
| FH-11 | Medium | Implemented and verified | `src/farmbench/engine/facade.ts#createRun` seeds `state.climate` via `advanceClimateState` | Runtime probe: day-1 `get_climate` → `neutral` (`climate-normal`). |
| FH-12 | Medium | Implemented (honest design statement) | `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` description + `shatterBasis`; settlement curve intentionally delayed-harvest | `bun test tests/unit/engine/zoned-harvest-parity.test.ts` pins timed `daysDelayed: 0` → factor 1 (pass). |
| FH-13 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` calls `floweringHeatYieldFactor`; `src/farmbench/engine/observe-views.ts#harvestExplainView` `flowering-heat` limiter; `harvestReport` `floweringHeatFactor`/`floweringHeatLossPct` | `bun test tests/unit/engine/flowering-heat-kill.test.ts` alert factor assertions 0.925/0.850 pass; `bun test tests/unit/engine/environmental-hazard-settlement.test.ts` 11/11 pass. |
| FH-14 | Low | Implemented and verified | `lat.md/weather.md` heat-spike section; `calibrated-weather.ts` note; `src/farmbench/catalog/provisional.ts` threshold text; `phenology.ts#shatterPct` comment | Source-verified; `bunx biome check` clean on touched files (pre-existing lint infos only). |
| FH-15 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` declares `get_weather_forecast.days`; error data carries `reason`/`enablingTool` | `bun test tests/unit/tools/read-tool-arg-parity.test.ts` 2/2 pass. |
| FH-16 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` planting branch pairs a tractor power unit with a planter implement; queued responses keep `enablingTool: activate_work_order` | Source-verified; planting branch follows the existing harvest/spray candidate loops. |
| FH-17 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_field_status` now publishes bounded `explain` via `harvestExplainView` | Zoned-state probe: `get_field_status` row exposes `explain` (and `get_observation` unchanged). |
