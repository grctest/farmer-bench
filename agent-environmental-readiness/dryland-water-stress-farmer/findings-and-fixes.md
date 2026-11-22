# Findings and fixes — dryland-water-stress farmer

Severity-ranked findings from a source-verified audit of the rainfed-drought operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the tool registries and the committed reference artifact. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `FileSystem.stat` failures on `src/**` for every available Bun binary (`/workspace/.tools/bun` 1.4.4, `/home/opencode/bun` 1.4.4); `bun src/farmbench/cli.ts --help` aborts at `EIO reading ".../cli/commands/archive-run.ts"`. No live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Stage-weighted Ky ET-deficit overlay is irrigation-gated; `WATER_STRESS_KY`/`etDeficitYieldFactor` never run for a rainfed stand. | 3–6 |
| F-02 | **Critical** | Live rainfed water penalty is a flat, stage-blind `soil.ts#waterStress`; flowering vs vegetative timing is priced identically. | 4, 6, 7 |
| F-03 | **High** | No water-stress / ET / recent-rain / stage-risk observation or alert; `FieldObservation` shows only raw soil water. | 1, 3, 5 |
| F-04 | Medium-High | `get_field_status` named in the prompt is not a registered tool; only a stale fallback-JSON entry exists. | 1 |
| F-05 | Medium-High | Stand sizing ignores stored moisture: `populationFactor = seedUnits / targetUnits` has no water input. | 1, 5, 6 |
| F-06 | Medium | Dry-spell severity uncalibrated; `gammaPrecipMm`/`PRECIPITATION_GAMMA` have no production caller; drought is a provisional 12%/7-day event. | 2, 3, 5 |
| F-07 | Medium | Duplicate/unused `yield.ts#waterStressFactor` (and alias `waterStress`) exported only via public barrels. | 4 |
| F-08 | **Critical** | No fixed seed is profitable; no stage-aware drought counterfactual or `dryland_water_stress` driver/scenario exists. | 7 |
| F-09 | Info (works) | Real water balance, live orientation reads, work-order settlement, bushel/cash settlement, 1460-tick clock, dual-basis scoring, no hidden irrigation rescue. | all |

---

## F-01 — Critical — stage-weighted Ky overlay is irrigation-gated

- **Evidence:** `etWaterQualityFactor` (`src/farmbench/engine/agronomy.ts#etWaterQualityFactor:97-124`) returns `input.legacyWaterQuality` immediately when `!input.irrigated` (`:107-114`). Its only production caller (`:1124-1135`) computes `irrigated` as `(state.water?.irrigationEvents ?? []).some(event => event.fieldId === field.id && event.yearIndex === context.completedClock.yearIndex)` (`:1130-1134`). The ETa/ETm inputs are fully assembled just above (`:1128-1129`: ETa from `soilWeatherFlux.waterFlux.evapotranspirationMm`, ETm from `localWeather.et0Mm * (drought ? 1.5 : 1) / 4`). Caller trace for `etDeficitYieldFactor|WATER_STRESS_KY|kyForCropStage|waterStressStageFor|waterStressCropIdFor` across `src/`: only `agronomy.ts:86,92,93,106,117,121`. The whole chain is live code, but unreachable for a field without an irrigation event that year.
- **Effect:** a dryland farm that deliberately excludes irrigation computes an ET deficit and throws it away. `WATER_STRESS_KY` (corn `VT_R1 = 1.5` vs `V6_V12 = 0.4`), `kyForCropStage` (`yield.ts:176-187`) and `waterStressStageFor` (`:152-173`) never execute. The persona's entire edge is inert; [[lat.md/crops#Yield and harvest]] describes these helpers as if live.
- **Fix:** remove the `!input.irrigated` clause from the guard at `agronomy.ts:107-108` (keep the finite/positive ETm checks). Keep the `Math.min(legacyWaterQuality, etDeficitYieldFactor(...))` at `:115-123` so the overlay can only worsen, never improve, on non-drought runs. Model irrigation purely as additional infiltrating water in `updateSoilWithFlux` (`soil.ts:345-430`), not as a precondition for drought pricing. Add a seeded test: unirrigated corn at `flowering` with ETa/ETm = 0.6 must produce `waterQuality ≈ 1 − 1.5×0.4 = 0.4`, below the legacy factor.

## F-02 — Critical — rainfed penalty is flat and stage-blind

- **Evidence:** the rainfed fallback `legacyWaterQuality: 1 - waterStress(cropNutrients.soil)` (`agronomy.ts:1127`) uses `soil.ts#waterStress:438-445`, a linear function of `(waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint)`. There is no `waterStressStageFor` call on that path. The only stage-like weighting on the settlement path is `CROP_STRESS_WEIGHTS` (`phenology.ts:393-411`, e.g. corn `[0.22, ...]`) applied by `dailyQualityProduct` (`:341-379`) — a per-crop constant, not the per-stage Ky table.
- **Effect:** identical soil moisture at `vegetative` and `flowering` yields identical water debit. Avoiding a dry spell at the sensitive stage earns no NAV advantage; "stage-weighted sensitivity" is not in the model for rainfed farms.
- **Fix:** after F-01, pass a stage-aware ETm (crop coefficient keyed by `waterStressStageFor`, `yield.ts:152-173`) into the flux so demand is stage-specific, and verify the Ky factor varies by stage in `dailyQualityProduct` (`phenology.ts:302-305`). Add a property test that two stands with the same soil moisture but different stages settle to different bushels.

## F-03 — High — no water-stress/ET/rain observation or alert

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts#FieldObservation:173-190`) exposes `soilWaterMm` (`:177`) plus temperature, GDD, stage and optional management fields, but no `waterStress`, `etActualMm`, `etPotentialMm`, `etDeficitMm` or `rainMmLast48h`. `buildObservation` (`:667-707`) has no drought/agronomic-weather alert source; grep for `drought|waterStress|soilMoisture|et0` in `observe.ts` returns zero matches. `get_weather_forecast` (`tools/registry/observe.ts:412-479`) shows precip/ET bands but no stage-risk overlay. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot perceive a building deficit or a critical-stage dry spell, cannot attribute a yield drop to drought versus heat/nutrient/pest, and cannot "understand a dry spell before it is too late."
- **Fix:** add the fields above to `FieldObservation` and populate them in `buildObservation` from the flux already computed at `agronomy.ts:694-702,1124-1135`. Add a `stageWaterRisk()` alert source naming the crop stage, `WATER_STRESS_KY` stage key and `enablingTool` for the planting/sizing seam.

## F-04 — Medium-High — `get_field_status` is not registered

- **Evidence:** `get_field_status` appears only in the stale `src/farmbench/tools/input-schema-fallbacks.json` and in `.pa-probe-*.ts` scripts; a search across all `src/**/*.ts` finds no registration. The real field reads are `get_fields` (`tools/registry/observe.ts:278`) and `get_soil_report` (`:758`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a provider agent following the prompt's stage-1 tool names may call a nonexistent tool and waste rounds, or conclude no field status is available.
- **Fix:** register `get_field_status` as an alias of `get_fields` in `observabilityToolEntries`/`observeToolEntries`, or correct the prompt and [[lat.md/tool-catalog#Observation and memory]] to the real names and regenerate `input-schema-fallbacks.json` so stale entries disappear.

## F-05 — Medium-High — stand sizing ignores stored moisture

- **Evidence:** `populationFactor = Math.min(1, seedUnits / targetUnits)` (`src/farmbench/tools/registry-work-order-planting.ts:310`), where `targetUnits = seedRate.quantity * field.acres` (`:309`). It is a seed-rate ratio with no `field.soil.waterMm` term. It is stored in `effectData.populationFactor` (`:577`) and frozen into the stand (`crop-completion.ts:640`), bounded to `(0,1]` by `state/invariants.ts:595-597`.
- **Effect:** the persona's "plant and size stands to match stored moisture" is unsupported; there is no moisture-driven population lever and no emerged-plant state to size against.
- **Fix:** add a moisture-aware stand-size advisory (and optionally an `emergedPlantsPerAcre` seam) so seeding rate can be chosen against `field.soil.waterMm` and field capacity; keep the existing invariant by expressing the recommendation as a seed-rate ratio.

## F-06 — Medium — uncalibrated dry-spell severity

- **Evidence:** `dailyWeather` (`weather.ts#dailyWeather:103-148`) sets `precipMm = (MONTHLY_NORMALS.precip / daysInMonth) * rainIntensity` (`:126`) with wet occurrence from `persistentNormal` (`:121-122`). `PRECIPITATION_GAMMA` (`calibrated-weather.ts:143-148`) is imported by `weather.ts:11` but never used, and `gammaPrecipMm` (`:160-181`) has no production caller. Drought events are a provisional `annual_probability: 0.12`, `duration_ticks: 28` (`catalog/data/events/events.json:5-12`). [[lat.md/weather#Daily weather]]
- **Effect:** dry-spell frequency/length/intensity are not tied to calibrated precipitation, so "stage-weighted drought exposure" is governed by arbitrary constants; a fixed seed may never exercise the strategy.
- **Fix:** generate wet-day amounts with `gammaPrecipMm` inside `dailyWeather`/`weatherForRunDay` while preserving the `weather` RNG stream, then add a fixed-seed assertion that a post-planting window with low soil water occurs by day 90.

## F-07 — Medium — duplicate water-stress abstraction

- **Evidence:** `yield.ts#waterStressFactor:40-45` and alias `waterStress` (`:103`) are exported only through public barrels (`public/engine.ts:900-901`, `public/engine-production.ts:61,117`) with no production caller. The live rainfed path calls `soil.ts#waterStress:438-445` instead. `waterStressCropIdFor` (`yield.ts:130-149`) *is* called (`agronomy.ts:106`) but only inside the gated helper.
- **Effect:** two similarly named concepts, one dead, invite an agent or future developer to wire the wrong one.
- **Fix:** delete the unused alias or re-route `agronomy.ts:1127` through a single canonical `waterStressFactor`-based API so there is one definition; update [[lat.md/crops#Yield and harvest]] accordingly.

## F-08 — Critical — no profitable fixed seed and no stage-aware counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45`: profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot each. `README.md:3-7`; [[lat.md/validity-evidence#Baselines]]: `scripts/check-reference-year.ts` verifies NAV/profit/lots but does not enforce a profitability floor because economics need calibration. No `dryland_water_stress` lifecycle driver exists in `runner/lifecycle-drivers.ts` (`LifecycleDriverId`, `LIFECYCLE_DRIVERS`, `DRIVER_BANDS`). [[lat.md/runner-scripts#Lifecycle drivers]]
- **Effect:** even a perfect stage-aware rainfed plan cannot reach positive NAV; there is no published band or counterfactual proving that drought timing changes the score at all.
- **Fix:** after F-01–F-06 land, add a `dryland_water_stress` driver/scenario with a score band and a flowering-vs-vegetative counterfactual; calibrate fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Calibration and performance]]

## F-09 — Info (verified working, no fix required)

- Real daily water balance with infiltration, runoff, drainage and ET (`soil.ts#updateSoilWithFlux:345-430`), stepped for every field each phase (`agronomy.ts:694-702`, 1460 ticks/year).
- Live, phase-safe reads: `get_fields` / `get_soil_report` / `get_weather_forecast` (`tools/registry/observe.ts:278,412-479,758`) and `get_climate` (`tools/registry/advanced-systems.ts:1614-1644`).
- Genuine exogenous drought shock (`agronomy.ts:521-525,695-696`; `events.json:5-12`) and narrow drought kill gate (`:1072-1098`) that cuts yield rather than wiping out a stand.
- Legacy water factor flows through `dailyQualityProduct` (`phenology.ts:341-379`), `cumulativeQuality` (`:327`), `biologicalYield` (`crop-completion.ts:786-789`) and `harvestedYield` (`:814-818`) into saleable lots and cash.
- Planting/harvest work orders and crop stands settle real state; four-phase/365-day clock and dual-basis NAV scoring ([[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).
- Rainfed isolation on the *rescue* axis: no water tool mutates an un-irrigated field's moisture; the drought effect stands on its own via the legacy factor.

## Recommended fix order

1. **F-01, F-02** — remove the `irrigated` gate and make the ETm/Ky path stage-aware; without this the persona's defining mechanic does not exist.
2. **F-03, F-04** — expose water stress, ET deficit, recent rain and stage risk through real observation tools/alerts, and fix the tool-name mismatch, so the agent can perceive and act before yield is lost.
3. **F-05, F-06** — add moisture-aware stand sizing and calibrate dry-spell generation so the strategy has levers and representative weather.
4. **F-07** — collapse the duplicate water-stress abstraction so later work wires a single API.
5. **F-08** — calibrate economics, enforce a profitability floor, and publish a `dryland_water_stress` driver plus stage-timing counterfactual; verify with `--seed 1` once the runtime EIO fault is cleared.
6. **F-09** — preserve as the regression baseline while the above land.
