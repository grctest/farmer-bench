# Findings and fixes - flowering heat and shatter (post-remediation re-audit)

Lens: heat at anthesis cutting grain set, and late dryness driving shatter loss
before harvest. Evidence labels follow the README convention: **source-verified**
(read in `src/`), **committed-artifact** (read from a committed file),
**historical** (prior report or prompt note), **runtime-probed** (none - no
runtime probe was run in this pass, and no tests, check chain or 365-day season
simulation were executed).

Previous report: 5 findings (H1, M1, M2, L1, L2). Disposition below:
**0 resolved, 2 partially resolved, 3 still present**. **12 new findings**
(3 High, 5 Medium, 4 Low).

## Resolved since previous audit

- **F-04 stage mismatch (prompt note) - Resolved.** The crop-to-rule-stage
  mapping now exists: `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`
  (lines 1744-1780) maps catalog ids (`corn`/`corn_early`, `soybean`, `sorghum`,
  `sunflower`, `pumpkin`, `canola`, the small grains, and flower ids) onto a
  `FLOWERING_HEAT_RULES` group and returns that rule's own `stage`
  (`VT_R1`, `R1_R2`, `anthesis`, `flowering`). `src/farmbench/engine/agronomy.ts#createAgronomySystem`
  passes it into `evaluateCropKillGates` (lines 1905-1911, 1912), which forwards
  `heatGroup.stage` to `floweringHeatYieldFactor` (lines 166-171). The former
  `stage !== rule.stage` early return can no longer fire on the live path.
- **Renamed/new symbols (prompt note) - Resolved.** `src/farmbench/engine/phenology.ts#stageForStandGdd`
  exists (lines 650-675) and is the stage writer in `advanceCropStandTick`
  (lines 761-774); `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`
  exists (lines 2738-2752) and is consumed by harvest settlement
  (`src/farmbench/engine/crop-completion-harvest.ts` lines 56, 1456).

### Post-remediation claim that is only partly true

- **F-05 perception improved via field harvest outlook and the calibrated
  shatter curve (prompt note) - Partially resolved.** `get_field_harvest_outlook`
  is registered (`src/farmbench/tools/registry/quotes.ts` lines 1095-1161) and
  the calibrated soybean shatter curve is live at settlement
  (`src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` lines
  360-379 calling `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`
  lines 562-573). But the outlook publishes only moisture and test weight, not
  shatter risk (same lines 1147-1158), the explain block re-derives the shatter
  formula instead of calling the settlement helper (L3), and flowering heat is
  still not itemised (L2).

## Disposition of the previous findings

| Id | Disposition | One-line evidence |
|---|---|---|
| H1 | **Partially resolved** | Warm-tail mechanisms now exist (`HEAT_SPIKE_PROBABILITY` 0.05, +5-9 C; heat regime +4 C; dome uplift), but no seed/scenario guarantees a hot day inside the flowering window. |
| M1 | **Still present** | `floweringHeatYieldFactor` still uses `(minimumLossPctPerDay + maximumLossPctPerDay) / 2` (`timing-curves.ts` lines 693-695). |
| M2 | **Still present** | `predictedFloweringDay` is still recomputed from `plantingDay` and `gddTarget` at a fixed 12 GDD/day (`phenology.ts` lines 467-470, 755-758); no production caller passes a weather series; `projectedAnthesisDayPercentiles` has no caller. |
| L1 | **Still present** | The stand stage is still one coarse `flowering` label over GDD fraction 0.5-0.7 (`phenology.ts#stageForGdd` lines 534-548); no anthesis sub-window is persisted. |
| L2 | **Partially resolved** | A `shatter-loss` limiter row now exists (`observe-views.ts` lines 3164-3168), but flowering heat is still folded into `stand-quality` (lines 3154-3158) with no row of its own. |

## Open findings by severity

No finding in this re-audit is Critical. Severity ranks impact on an agent
playing the flowering-heat/shatter lens, not confidence in the code.

## High

### H1. Defining heat thresholds are not guaranteed to be reached at flowering (Partially resolved)

- Evidence (**source-verified**): `FLOWERING_HEAT_RULES` (`timing-curves.ts`
  lines 585-675) sets 32-38 C graded/kill thresholds. July `MONTHLY_NORMALS`
  tMax is 30 C (`weather.ts` lines 240-257), but the generator now has a warm
  tail the previous report did not credit: a 5% summer heat-spike uplift of
  5-9 C (`weather.ts#HEAT_SPIKE_PROBABILITY`, `#HEAT_SPIKE_MIN_UPLIFT_C`,
  `#HEAT_SPIKE_MAX_UPLIFT_C`, lines 262-267; `#heatSpikeUpliftC`, lines
  1374-1385), a +4 C tMax heat regime (`weather.ts#applyClimateRegime`, lines
  1416-1421, also applied by `#applyClimateRegimeState`, lines 1954-1994), and a
  heat-dome uplift of 6.6-9 C (`events.ts` lines 382-393). The heat-dome live
  trigger is 32 C for 1 July day; the declared 35 C x 5-day trigger remains
  aspirational (`calibrated-weather.ts#CALIBRATED_EXTREMES` lines 353-367).
- Impact: a spike day in July is almost certainly above 32 C, but whether one
  lands inside the roughly 20-30 day flowering window is seed-dependent, and
  soybean's `minimumHotDays: 4` needs four consecutive hot days, which isolated
  5% spikes do not produce. The prompt's current note still reports the
  thresholds unreachable on the audit seeds; this static pass cannot confirm or
  refute per-seed reachability. The branch is not structurally unreachable - it
  is simply not guaranteed or pinned.
- Fix: add a scenario/seed that guarantees at least one >32 C day (and, for
  soybean, a 4-day streak) inside the flowering GDD window, pin it with a band
  test, and publish a `floweringHeatRisk` readout so the run proves the branch
  was exercised. Do not rely on the 5% spike intersecting the window by chance.

### H2. Standing shatter is accrued and alerted but never settled (New)

- Evidence (**source-verified**): `phenology.ts#advanceCropStandTick` writes
  `stand.shatterPct` every Night after maturity (lines 804-817) with the comment
  "Settlement consumes the persisted value". But the only reader of
  `shatterPct` in `src/farmbench` is the alert at `observe-alerts.ts` lines
  1383-1397 (grep: `phenology.ts` writer, `observe-alerts.ts` reader only).
  Harvest settlement computes biological yield from
  `yieldPotentialPerAcre x cumulativeQuality` (`crop-completion-harvest.ts` lines
  676-679) and `#harvestShatterFactor` reads moisture/delay, never
  `stand.shatterPct` (lines 360-379, 816-823). The zoned path is the same
  (`crop-zone-commit.ts` lines 614-632). `shatterPct` is not in
  `FieldObservation` and not stamped on the lot (`crop-completion-harvest.ts`
  lines 1537-1545 stamp only the harvest-time shatter).
- Impact: the "late dryness before harvest" half of the lens is observation-only
  for the standing crop. The alert tells the agent the stand "has shed X% ...
  cut with harvest_field before more is lost", but cutting recovers nothing; an
  agent that harvests early pays moisture dockage for no avoided loss, and one
  that waits pays nothing extra from this path. It also makes the previous
  report's stage-5 "what works" claim false.
- Fix: pass the persisted value into settlement, e.g. add
  `standingShatterPct: stand.shatterPct ?? 0` to `harvestShatterFactor` and
  combine the two as one joint loss (`1 - (1 - harvest)(1 - standing)`) or take
  the larger, then stamp `standingShatterPct` on the lot. To avoid double
  counting with the `daysDelayed` term, either drop the delay base when the
  standing value exists or define the harvest curve as the residual only. If the
  value is intended advisory, remove the "Settlement consumes" comment and
  relabel the alert `settlementInput: false`.

### H3. The persona's profit lane is an injected-yield NAV proxy, and it is not marked as a proxy (New)

- Evidence (**source-verified**): `src/farmbench/runner/lifecycle-drivers-environmental.ts#pairedCropStand`
  (lines 284-311) builds a synthetic `corn_early` stand with a 1,000 GDD target,
  200 bu/ac yield potential and a caller-set `biologicalYieldPerAcre`;
  `#cropTransform` (lines 313-322) patches it onto the first field;
  `#cropLens` (lines 529-543) is the generic wrapper; and the
  `flowering-heat-shatter-farmer` entry (lines 843-846) injects 160 vs 60 bu/ac
  for arms `protected-bloom` vs `heat-shattered`. `#lensSpec` defaults
  `proxy = false` (lines 236-256), so this lane carries no proxy flag even
  though it never runs a heat or shatter mechanic. `runLensCounterfactual`
  (`scenario-library.ts` lines 896-936) runs both arms for `spec.horizonDays ?? 1`
  day, and `crop-valuation.ts` prices `stand.biologicalYieldPerAcre` directly
  (lines 53-56), so the delta is the valuation of the injected number.
- Impact: this is the prompt's "[High] profit is an injected-yield proxy". The
  benchmark's profit signal for this persona measures NAV arithmetic on a
  synthetic stand, not whether an agent dodges anthesis heat or shatter. An
  agent that never checks the forecast scores the same, and because `proxy` is
  absent a consumer cannot tell the lane is synthetic.
- Fix: mark it `proxy: true` at minimum (`cropLens` needs a proxy parameter or
  the entry moved to `pairedLens(..., true)`). Better: price the real seam - two
  arms differing only in bloom-time exposure run through
  `evaluateCropKillGates` and harvest settlement, with the pass delta coming
  from a settled lot rather than a field patch. Add a guard that a lens whose
  transform sets `biologicalYieldPerAcre` directly must be flagged proxy.

### H4. Graded flowering-heat loss is diluted to near zero by season-mean quality aggregation; only the kill is consequential (New)

- Evidence (**source-verified**): `crop-kill-gates.ts#evaluateCropKillGates`
  applies `floweringHeatFactor` (lines 156-171); `agronomy.ts` folds it into
  `thermalQuality` (lines 2011-2032); `phenology.ts#addQualitySample` accumulates
  it per tick (lines 929-978) and `#seasonQualityIndex` averages each category
  over the whole season before applying the weighted product (lines 1027-1060),
  with corn thermal weight 0.17 (`#CROP_STRESS_WEIGHTS`, line 879). The counter
  also increments only at Night (`crop-kill-gates.ts` line 164), so the first hot
  day loses only one of four ticks.
- Impact (arithmetic, not a probe): one corn hot day drops that day's thermal
  mean by roughly 0.075/4 = 0.019, which the season mean divides by N (about
  120 daily records) and the 0.17 weight scales again - on the order of 0.003%
  of cumulative quality. Ten hot days is about 0.1%. A stand killed by heat is
  set to `cumulativeQuality <= 0.02` (`agronomy.ts` lines 1922-1936), so the
  heat branch only matters as all-or-nothing kill. Planting-date steering
  therefore has almost no graded payoff, which is exactly what the persona's
  edge is supposed to measure.
- Fix: persist a flowering heat survival factor on the stand (multiply each hot
  day's `floweringHeatFactor`) and apply it once at harvest to biological yield,
  alongside shatter, instead of (or in addition to a clearly separated) daily
  quality path. If the quality path stays, aggregate stress across days as a
  product rather than a mean. Add a band test asserting 5 hot days at 32-34 C
  moves harvested bushels by the published 25-50%, not by 0.1%.

## Medium

### M1. Graded heat loss collapses the calibrated band to its midpoint (Still present)

- Evidence (**source-verified**): `timing-curves.ts#floweringHeatYieldFactor`
  lines 693-695 use `(rule.minimumLossPctPerDay + rule.maximumLossPctPerDay) / 2`.
  Corn (5-10), sorghum (2-4), sunflower (2-4), canola (3-5) and cut flowers (2-4)
  therefore always lose the midpoint regardless of how far above threshold the
  day was; the identical midpoint is re-derived in the alert
  (`observe-alerts.ts` lines 1350-1357).
- Impact: the published band is fiction for every crop with a range, and a day
  at 39 C prices the same as a day at 33 C.
- Fix: `const exceedance = clamp01((maxTempC - rule.thresholdC) / (rule.killThresholdC - rule.thresholdC)); const lossPerDayPct = rule.minimumLossPctPerDay + exceedance * (rule.maximumLossPctPerDay - rule.minimumLossPctPerDay);`.

### M2. Anthesis projection is still not weather-updated (Still present)

- Evidence (**source-verified**): `phenology.ts#predictedFloweringDayFor` supports
  a `dailyGddByDay` series (lines 22-71), but `createCropStand` (lines 467-470)
  and `advanceCropStandTick` (lines 755-758) call it with only `plantingDay` and
  `gddTarget`, so it always uses `CALIBRATED_DAILY_GDD` (12, line 15) and returns
  the same date all season. `frostEscapeProjectionFor` also divides by the fixed
  rate (line 150). `projectedAnthesisDayPercentiles` (lines 78-104) has no
  production caller (grep). `get_field_status` labels the result
  `basis: 'fixed mean GDD/day from planting'` and `advisory: true`
  (`observability.ts` lines 712-722), which is honest but not steerable.
- Impact: the agent cannot join a planting decision to heat exposure; by the
  time stage/GDD progress reveals a shift, the planting date is locked.
- Fix: build `dailyGddByDay` from the stand's observed `qualityHistory[].growthGdd`, then the 7-day forecast, then climatological normals; feed regime-perturbed samples to `projectedAnthesisDayPercentiles` and publish p10/p50/p90 with the basis label beside the planting window in `get_field_status` and `get_crop_guide`.

### M3. No pre-flowering heat-risk join: thresholds are unpublished and anthesis is not compared with the forecast (New)

- Evidence (**source-verified**): no file under `src/farmbench/tools` references
  `FLOWERING_HEAT_RULES` or `floweringHeatGroup` (grep). `get_field_status`
  publishes stage, GDD and the fixed-rate flowering day
  (`observability.ts` lines 712-722) but no crop heat threshold or forecast-day
  flag. The flowering-heat alert only exists once `floweringHotDays >= 1`
  (`observe-alerts.ts` lines 1346-1379), i.e. after the loss has begun. The
  forecast is capped at 7 days (`weather.ts#forecastWeather` lines 620-634), and
  `forecastMaxTempCAtFlowering` survives only in the global fallback vocabulary
  (`input-schema-fallbacks.json` `all[]`) with no handler or per-tool schema.
- Impact: the persona's central decision - steer anthesis away from a hot
  window - cannot be made from the public surface; the agent can only react.
- Fix: publish a `floweringHeat` block (per-crop `thresholdC`, `killThresholdC`,
  `minimumHotDays`, projected anthesis p10/p50/p90, and the forecast tMax band
  for any day inside it) from `get_field_status`, with `get_weather_forecast`
  as the enabling tool. Wire `projectedAnthesisDayPercentiles` rather than a new
  parallel projection.

### M4. A heat-killed stand has no in-season cause readout, and the graded heat alert keeps firing after the kill (New)

- Evidence (**source-verified**): `FieldObservation` has `crop: {id, stage}`
  (`observe.ts` lines 1078-1081) but no `deathCause`; `get_field_status`
  publishes `crop.stage` only (`observability.ts` lines 978-986). Only hail death
  is surfaced (`observability.ts` line 709; `observe-views.ts` line 3887). The
  heat alert (`observe-alerts.ts` lines 1346-1379) has no stage guard, so after
  a heat kill it still reports "loss applies without a kill".
- Impact: the agent sees `failed` without why, cannot attribute it to heat, and
  may be told the opposite by the alert.
- Fix: add `deathCause`/`failedOnDay` to `FieldObservation` and `get_field_status`, emit a heat-kill alert with an enabling tool (`get_field_status` or `harvest_field`), and skip the graded heat alert when `stand.stage === 'failed'`.

### M5. The flowering-heat alert re-derives the loss formula and ignores the heat-dome band; the settled factor is never persisted (New)

- Evidence (**source-verified**): `observe-alerts.ts` lines 1350-1357 recompute
  `1 - ((min + max) / 2 / 100) * hotDays` locally. Settlement computes the factor
  in `crop-kill-gates.ts` lines 166-171 and additionally applies
  `domeLossPerDay` (lines 172-187). `CropStandTelemetry` (`crop-zones.ts` lines
  1782-1800) has no `floweringHeatFactor`, and agronomy's telemetry patch
  (`agronomy.ts` lines 1960-1995) does not write one.
- Impact: the alert the agent reads can disagree with the loss actually applied,
  and a formula fix (M1) must be made twice.
- Fix: write `floweringHeatFactor` (and the hot-day count) into the stand telemetry from agronomy, and have the alert read the persisted factor. If it must derive, call `floweringHeatYieldFactor(heatGroup.crop, heatGroup.stage, tMaxC, hotDays)` and include the dome band.

### M6. The flowering-heat alert recommends irrigation, which cannot change any input to the heat gate (New)

- Evidence (**source-verified**): `observe-alerts.ts` lines 1361-1367 offer
  "open the flowering window and irrigate with irrigate_field" when the field
  has a water system. The heat gate reads only stage, `tMaxC`, hot days and
  `domeLossPerDay` (`crop-kill-gates.ts` lines 156-187); irrigation enters
  `waterQuality`, not thermal quality (`agronomy.ts` lines 1946-1954,
  2011-2032), and no canopy-cooling factor exists (grep for `canopyTemp`/
  `cooling` finds only flower-cooler and dairy paths).
- Impact: the alert points the agent at a paid action that cannot prevent the
  named loss - a misleading enabling-tool hint.
- Fix: remove the irrigation remedy; state that there is no in-season remedy for heat at anthesis, or offer only real levers (harvest timing, shade structure if one exists, next-season variety/planting date) and point to `get_field_status`.

### M7. Heat-dome temperature uplift is missing from the field-status weather read and its forecast (New)

- Evidence (**source-verified**): `observability.ts#weatherForRead` (lines
  2313-2323) calls `weatherForStateRead` without `events` or `tick`; the field
  observation's `weatherOutlook` (`observe-views.ts` lines 3782-3801) calls
  `weatherForField`/`forecastWeatherWithConfidence` without them too.
  `weather.ts#resolveWeatherForDay` applies `activeHeatDomeUpliftC` only when
  both are supplied (lines 2098-2121), while the agronomy tick does supply them
  (`agronomy.ts` lines 1267-1274).
- Impact: during an active heat dome the agent's settled and forecast tMax read
  cooler than the stand actually experiences, exactly when heat at flowering
  matters.
- Fix: thread `events: state.events` and `tick: state.clock.ticks` through
  `weatherForRead`, `weatherForField` and the forecast options in the field
  observation (or resolve the day once in the tool and pass it down).

## Low

### L1. No anthesis sub-window (Still present)

- Evidence (**source-verified**): `phenology.ts#stageForGdd` returns one
  `flowering` label for GDD fraction 0.5-0.7 (lines 534-548);
  `FLOWERING_GDD_FRACTION` is only the projection midpoint (lines 198-199);
  `crop-kill-gates.ts` counts every hot day in that whole stage (lines 160-171).
- Impact: a hot day at the start of flowering and one after pollination are
  priced identically.
- Fix: persist anthesis start/end GDD fractions on the stand and count hot days only inside it.

### L2. Heat and shatter are not both itemised in the explain block (Partially resolved)

- Evidence (**source-verified**): `observe-views.ts#harvestExplainView` now pushes
  a `shatter-loss` row (lines 3164-3168), but flowering heat has no row; it is
  buried in `stand-quality` (`1 - cumulativeQuality`, lines 3154-3158).
- Impact: the agent cannot see how much of the harvest gap came from heat.
- Fix: add `flowering-heat` and `standing-shatter` rows fed by persisted stand factors (M5, H2).

### L3. The explain block duplicates the shatter formula and mislabels the soybean curve (New)

- Evidence (**source-verified**): `observe-views.ts` lines 3096-3109 re-implement
  `harvestShatterFactor` inline (soybean calibrated branch plus the generic
  curve) instead of calling
  `crop-completion-harvest.ts#harvestShatterFactor` (lines 360-379); the limiter
  source at line 3167 says `timing-curves.ts#shatterLossFactor` even for
  soybean's `calibrated-weather.ts#soybeanShatterBushelsPerAcre`.
- Impact: a curve change can make the published limiter disagree with settlement,
  contradicting `lat.md/crops.md`'s "same helpers ... never re-derives a parallel
  number".
- Fix: call `harvestShatterFactor` and label the source by crop (soybean:
  `calibrated-weather.ts#soybeanShatterBushelsPerAcre`; other grain:
  `timing-curves.ts#shatterLossFactor`).

### L4. `FLOWERING_HEAT_RULES.stage` is tautological at its only caller (New)

- Evidence (**source-verified**): `floweringHeatGroup` returns the rule's own
  stage (`crop-zones.ts` lines 1744-1780), and `crop-kill-gates.ts` passes that
  value to `floweringHeatYieldFactor` (lines 166-171), whose check
  `stage !== rule.stage` (`timing-curves.ts` line 691) therefore can never
  return early. The real gate is the hardcoded `input.stage === 'flowering'`
  (`crop-kill-gates.ts` line 160).
- Impact: dead condition and a misleading field; a future caller passing the
  stand stage would silently get no heat loss for crops whose rule stage is
  `VT_R1`/`anthesis`/`R1_R2`.
- Fix: pass the stand stage and map inside the factor, or delete the `stage`
  parameter and field so the gate is explicit.

### L5. `projectedAnthesisDayPercentiles` is documented but has no production caller (New)

- Evidence (**source-verified**): defined at `phenology.ts` lines 78-104; grep
  over `src/farmbench` finds no caller. `lat.md/crops.md` (line 44) advertises it
  as extending the projection to anthesis p10/p50/p90.
- Impact: the documented anthesis uncertainty surface is unavailable to the agent.
- Fix: wire it into the `floweringHeat` readout (M3) with observed/forecast GDD samples, or remove it from the docs and the module.

### L6. Harvest summaries drop the heat and shatter outcome (New)

- Evidence (**source-verified**): `HarvestSummaryRecord` carries acres,
  bushels, moisture, grade, test weight, revenue, cost and net
  (`lat.md/crops.md` line 66), with no `floweringHotDays` or `shatterLossPct`;
  the lot's `harvestReport` does carry them
  (`crop-completion-harvest.ts` lines 1537-1545).
- Impact: the year-recap read (`manage_harvest` status) cannot show whether a field's year was a heat or shatter year after rollover.
- Fix: add optional `floweringHotDays` and `shatterLossPct` to the summary row (and the invariant's field checks), sourced from the same lot report.

## Checked and working

- Hot days are counted only in the rule stage and the kill gate uses the crop's own kill threshold/count (`crop-kill-gates.ts` lines 148-260).
- The heat-dome impact band is wired from `CALIBRATED_EXTREMES` into the kill gate (`events.ts` lines 382-393; `crop-kill-gates.ts` lines 172-187).
- `floweringHotDays` persists on the stand (`crop-zones.ts` lines 1782-1814; `agronomy.ts` line 1973) and on the harvest lot (`crop-completion-harvest.ts` lines 1543-1545).
- Harvest-time shatter is real and stamped on the lot in both the whole-field and zoned paths (`crop-completion-harvest.ts` lines 360-379, 816-823, 1537-1540; `crop-zone-commit.ts` lines 614-632).
- The calibrated soybean shatter curve is live (`calibrated-weather.ts` lines 562-573) and drydown is weather-driven (`harvest-moisture.ts`).
- Heat loss reaches `cumulativeQuality` and therefore harvested bushels and revenue (`agronomy.ts` lines 2011-2032; `phenology.ts` lines 1027-1060; `crop-completion-harvest.ts` lines 676-679).
