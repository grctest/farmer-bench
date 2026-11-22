# Stage 4 — Flowering heat

This is the core of the persona: a hot day during flowering should cut grain set through a stage-specific factor, and extreme heat should be fatal. The codebase contains both a legacy and a calibrated heat curve, plus a real catastrophic heat-kill gate — but the two curves are dead in the season, and the live kill gate uses a different, higher threshold than the calibration and ignores hot-day counts. The result is a mechanic that is partly live but uncalibrated and largely invisible to the agent.

## What works

- `floweringHeatFactor(maxTempC, hotDays)` (`src/farmbench/engine/timing-curves.ts:230-242`) is implemented and, within its own formula, sensible: neutral below 35 °C, then up to 50 % loss scaled by `min(1, hotDays / 3)`. It is called by `scripts/calibration-report.ts:477` to compute a heat-affected temp range, so it is not untested dead syntax.
- `floweringHeatYieldFactor(cropId, stage, maxTempC, hotDays)` (`timing-curves.ts:456-475`) implements the Plan 29 calibrated rules in `FLOWERING_HEAT_RULES` (`:432-454`): corn 35 °C / 5–10 %/day from 1 hot day at `VT_R1`; soybean 35 °C / 3 %/day from 4 hot days at `R1_R2`; small grain 32 °C / 4 %/day from 1 hot day at `anthesis`.
- **A real anthesis heat kill exists.** `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:498-1266`) kills a `flowering` stand when `tMaxC >= (upperTempC ?? 32) + 6` *and* yesterday's `thermalQuality < 0.9` (`:1099-1107`); it writes `stage: 'failed'`, `dailyQuality: 0`, `cumulativeQuality <= 0.02` and `deathCause: 'heat'` (`:1109-1123`). This is a genuine state mutation, not a notice. [[lat.md/crops#Planting timing and weather losses]]
- Generic heat damage is live every tick: `heatStressFactor(tMaxC, upperTempC ?? 32)` folds into `thermalQuality` (`agronomy.ts:891-898`, `yield.ts:57-67`), so a hot day anywhere in the season reduces the quality integral that drives yield.
- The calibrated heat dome exists as data with a realistic trigger and band (`>35 °C for at least 5 July days`, `cornPollinationLossPerDay: [0.05, 0.1]`) at `src/farmbench/engine/calibrated-weather.ts:262-270`. [[lat.md/events-markets#Events]]

## What is broken or missing for an AI agent

- **The calibrated curve has no caller.** `floweringHeatYieldFactor` and `FLOWERING_HEAT_RULES` have zero call sites outside their own module (repo-wide grep); `floweringHeatFactor` is used only by `scripts/calibration-report.ts:477`. Neither reaches `createAgronomySystem`. [[lat.md/crops#Planting timing and weather losses]] describes them as live loss graders, which is not the current state.
- **Stage-name mismatch guarantees neutrality if wired naively.** `stageForGdd` emits `'flowering'` (`phenology.ts:211-225`); `floweringHeatYieldFactor` returns 1 unless `stage` is `'VT_R1'`/`'R1_R2'`/`'anthesis'`. The mapping helper `waterStressStageFor` (`yield.ts:151-173`) exists for water stress only.
- **The live kill threshold is not the calibrated threshold.** Corn/soybean `upper_c = 30 °C` in the crop catalog (e.g. `catalog/data/crops/corn.json:6`, `soybean.json:6`) so the kill requires ≈36 °C, not the 35 °C of the calibrated rule or the heat-dome band. With July `tMax` normal 30 °C and only bounded persistent/daily offsets (`weather.ts:83,103-148,877-900`), 36 °C at the narrow 0.5–0.7 GDD flowering window is rare. The persona can rarely demonstrate fatality on a fixed seed.
- **Hot-day duration is ignored.** The kill gate tests only today's temperature and yesterday's thermal quality; it has no 1-day corn / 4-day soybean counter, so a single hot day behaves like a sustained heat wave.
- **The heat-dome band is inert.** `CALIBRATED_EXTREMES` is consumed by `scripts/calibration-report.ts` and band tests; `extremeEnabled`, `extremeSeverityMidpoint` and `extremeAnnualProbability` (`calibrated-weather.ts:308-340`) have no production caller, so no event applies the 5–10 %/day pollination loss to a stand. [[lat.md/testing-readiness#Stress horizons and comparability]]
- **The kill is silent.** `deathCause: 'heat'` is written (`agronomy.ts:1116`) but never published in `FieldObservation` (`observe.ts:172-190`) or any alert (`:885-969`). The agent sees `stage: 'failed'` and a yield collapse with no reason and no `enablingTool` for replant.

## How to fix

- In `createAgronomySystem` (`agronomy.ts:498`), while `stage === 'flowering'`, translate the stage via `waterStressStageFor`-equivalent, maintain a bounded consecutive-hot-day counter on the stand, call `floweringHeatYieldFactor(cropGroup, calibratedStage, localWeather.tMaxC, hotDays)`, and fold the result into `thermalQuality` (or a dedicated heat channel) before `advanceFieldCrop` at `:1136`. Keep the kill gate as a separate catastrophic branch but align its threshold to `FLOWERING_HEAT_RULES` and the hot-day count.
- Delete the duplicate legacy `floweringHeatFactor` from the live path or make it delegate to the calibrated function; keep `scripts/calibration-report.ts:477` pointed at the single canonical implementation so the report cannot drift from simulation.
- Wire `CALIBRATED_EXTREMES` heat-dome severity into the same stage-specific factor (or into an active event effect in `createEventSystem`, `src/farmbench/engine/events.ts`) and assert in a seeded test that a 35 °C × 5-day flowering event reduces harvested bushels versus a control.
- Publish `deathCause`, applied heat factor and hot-day count in `FieldObservation` plus a `floweringHeatAlerts()` source in `buildObservation` (`observe.ts:935-969`) with `enablingTool: 'plant_field'` (steer) / `'plant_field' replant:true` (recovery).

## Evidence

Source-verified: `timing-curves.ts:230-242,432-475`; `scripts/calibration-report.ts:82,85,475,477`; `agronomy.ts:498-1266` (esp. 891-898, 1099-1123); `phenology.ts:211-225`; `yield.ts:57-67,151-173`; `calibrated-weather.ts:262-270,308-340`; `weather.ts:83,103-148,877-900`; `catalog/data/crops/corn.json:6`, `soybean.json:6`; `observe.ts:172-190,885-969`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
