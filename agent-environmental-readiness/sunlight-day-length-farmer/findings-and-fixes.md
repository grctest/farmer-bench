# Findings and fixes — sunlight / day-length farmer

Severity-ranked findings from a source-verified audit of the sunlight/day-length operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and the crop catalog. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `DailyWeather.solarMj` is generated but consumed by no engine system; solar radiation cannot pace development, quality or yield. | 1, 3, 6, 7 |
| F-02 | **High** | Vernalization/photoperiod are hardcoded to `winter_wheat` only; catalog `vernalization_included` is unread by the engine and no crop publishes photoperiod data. | 2, 4, 5 |
| F-03 | **High** | `photoperiodFactor` is clamped with `Math.min(1, …)` so day length can only delay GDD (never accelerate) and does nothing above a 12 h critical day. | 5 |
| F-04 | Medium-High | Day length uses a separate hardcoded `DAYLIGHT_LATITUDE_DEG = 42`, not `AMES_ANCHOR.latitudeDeg = 42.03` or field location; the anchor has no live-generator consumer. | 1, 3, 5 |
| F-05 | Medium-High | Vernalization is an elapsed-days × current-soil-temp proxy, not an integrated chill history, and is a continuous GDD multiplier, not a stem-extension gate. | 4 |
| F-06 | Medium-High | No observation, alert or enabling tool exposes day length, solar, GDD target, base temperature, vernalization or photoperiod. | 1, 4, 5 |
| F-07 | Medium | Observed `field.gddAccrued` is a bare-field accumulator that is not the stand GDD driving stages and is not reset at planting/harvest. | 1, 2, 6 |
| F-08 | Medium | Dead/duplicate phenology entry points (`advanceStandDay`, `advanceStandDayWithClimate`, `vernalizationFraction`, `daylightResponseFactor`). | 3, 4, 5 |
| F-09 | **Critical** | The only photoperiod-sensitive crop (winter wheat, 1650 GDD, Aug–Oct planting) cannot plausibly mature in one March–February 365-day season. | 2, 7 |
| F-10 | **Critical** | No fixed seed is profitable; no light scenario/driver exists, so light strategy cannot move the score. | 7 |
| F-11 | Info (works) | Base/upper-cutoff GDD, per-tick stand mutation, stage→quality/harvest timing, planting settlement from true sowing day, work orders, 1460-tick clock, dual-basis scoring. | 2, 3, 6 |

---

## F-01 — Critical — solar radiation is generated but never consumed

- **Evidence:** `DailyWeather.solarMj` is declared at `src/farmbench/engine/weather.ts:30` and generated at `:128` as `max(2, 8 + 12*sin(day/365*PI))` — seed-free, cloud-free, latitude-free. A caller trace finds only `:210` (`validateDailyWeather`), `:277` (`forecastWeather`) and `:308` (`forecastWeatherWithConfidence`); no engine system reads it. `gddForDay` (`src/farmbench/engine/phenology.ts:188-208`) and `effectiveGddForDay` (`:636-663`) consume only temperatures. Neither `applyClimateRegime` (`weather.ts:609-652`) nor `applyClimateRegimeState` (`:923-946`) modifies solar. `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` (`calibrated-weather.ts:27`) is a calibration target, not a live input; `AMES_ANCHOR`'s only source use is `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:38-40`). [[lat.md/weather#Daily weather]]
- **Effect:** a sunny versus cloudy day produces identical GDD, stage, quality and yield. The persona's solar-radiation edge is zero. [[lat.md/crops#Crop development]]
- **Fix:** make `solarMj` seeded and cloud-coupled (derive from `AMES_ANCHOR.solarMjPerM2PerDay`, rain occurrence and `SPATIAL_WEATHER_CORRELATION` from `calibrated-weather.ts:186-190`), then consume it: either add a bounded radiation modifier inside `effectiveGddForDay` (`phenology.ts:636-663`) for configured crops or a dedicated `solarQuality` category folded into `dailyQualityProduct` (`phenology.ts:341-379`) with published sensitivities. Add a seeded counterfactual asserting identical temperatures but different solar → different flowering day/quality/yield. Retire the bare calendar sinusoid or document it as provisional. Keep the `weather` RNG stream isolated so other domains stay bit-identical ([[lat.md/simulation#Determinism]]).

## F-02 — High — light/thermal gating is hardcoded to one crop and catalog flags are dead

- **Evidence:** `quarterlyCropGdd` returns plain thermal GDD for every crop except `cropId === 'winter_wheat'` (`src/farmbench/engine/agronomy.ts:477`); only that branch calls `effectiveGddForDay` with vernalization/photoperiod (`:478-495`). The catalog flag `gdd.vernalization_included` is true only for winter wheat (`catalog/data/crops/winter_wheat.json:9`) and is consumed only by `catalog/schemas.ts:162` and `catalog/crops.ts:45`, never by `createAgronomySystem`. No crop JSON contains photoperiod/critical-day keys; `CropStand` (`phenology.ts:26-58`) has no vernalization or photoperiod fields.
- **Effect:** soybean (short-day sensitive) and every other crop cannot respond to day length; adding a requirement in catalog data has no runtime effect.
- **Fix:** add `vernalizationRequiredHours`, `criticalDayLengthHours`, `photoperiodSensitivity` and `response: 'long'|'short'|'none'` to the crop GDD catalog block and schema and to `CropStand`/`CropStandInput` (`phenology.ts:26-58,93-116`), then replace the `cropId` hardcode in `quarterlyCropGdd` with a data-driven lookup. Keep the ungated path byte-identical for crops with no requirements (standard-ruleset comparability, [[lat.md/architecture#Rulesets and comparability]]). Add seeded per-crop tests.

## F-03 — High — photoperiod can only delay, never accelerate

- **Evidence:** `photoperiodFactor` returns `clamp(dayLength/critical, 0, 1+sensitivity)` (`src/farmbench/engine/phenology.ts:608-609`), but `effectiveGddForDay` applies `Math.min(1, photoperiodFactor(...))` (`:654-661`). With `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12` and `...SENSITIVITY = 0.5` (`agronomy.ts:132-136`), any day >12 h yields factor 1 (no effect) and only days <12 h slow GDD.
- **Effect:** the persona cannot accelerate flowering into favourable light; day length is a one-way winter brake. [[lat.md/crops#Crop development]]
- **Fix:** decide and document semantics. To support acceleration, replace `Math.min(1, …)` with a bounded `Math.min(1 + sensitivity, …)` (already the function's own ceiling) for long-day crops, keeping short-day crops as a ≤1 brake; expose the applied multiplier. Add a test that a long-day crop reaches `flowering` earlier under longer days and a short-day crop later.

## F-04 — Medium-High — day length not anchored to the calibrated location

- **Evidence:** `dayLengthHours` is real astronomy (`agronomy.ts:422-437`) but is always called with `DAYLIGHT_LATITUDE_DEG = 42` (`:130,490`). `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:19`) is never used by the live generator; `AMES_ANCHOR` has no production consumer beyond `amesPrecipitationAnchorGapMm` (`:38-40`). `SolarMjPerM2PerDay` is likewise a target only.
- **Fix:** source latitude from `AMES_ANCHOR.latitudeDeg` (or a field-location/season-run-config value) in `quarterlyCropGdd`, retire the duplicate constant, and add a band test that `dayLengthHours` at the anchor latitude matches published solstice/equinox day lengths ([[lat.md/validity#Calibration and performance]]).

## F-05 — Medium-High — vernalization is a proxy and not a hard gate

- **Evidence:** `chillingHoursSincePlanting` computes `elapsedDays * 24 * hourlyRate` with `hourlyRate = soilTempC < 7 ? 1 : 0.15` (`agronomy.ts:458-460`, `CHILLING_SOIL_TEMP_C` at `:418`) — today's soil temperature rescales all elapsed days. `WINTER_WHEAT_CHILLING_HOURS = 600` (`:127`) is provisional. `vernalizationProgress` (`phenology.ts:576-589`) is consumed as a continuous multiplier in `effectiveGddForDay` (`:644-650`); there is no `vernalized` flag, no `requiredChillingHours` on the stand, and no discrete stem-extension threshold in `stageForGdd` (`:211-225`).
- **Fix:** add a bounded per-stand chill accumulator advanced each tick from soil temperature; persist `vernalized` and gate the `vegetative → flowering` transition explicitly (or document the soft-gate semantics). Add a seeded test flipping the gate at 600 chill hours and an observation field exposing the fraction.

## F-06 — Medium-High — no light/thermal observation or enabling tool

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and its builder (`:672-706` / `buildObservation:667`) expose only field soil/water/trafficability, a GDD number and crop id/stage. No alert source in `:885-1338` mentions light, solar, GDD target, vernalization or photoperiod. `get_climate` (`advanced-systems.ts:1614-1645`) reports regime/history (null in year zero) only. `get_crop_guide` (`observability.ts:1017-1079`) returns a GDD target from the separate `ZONE_GDD_TARGETS` table (`:1030`), not base temperature/requirements. Fallback schemas (`input-schema-fallbacks.ts#fallbackArgKeysFor:240-247`, `ALL_TOOL_ARG_KEYS:105-107`, `input-schema-fallbacks.json`) have no light/GDD argument keys and there is no enabling tool for any light gate. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/tools#Observations]]
- **Fix:** add `dayLengthHours`, `solarMj`, `latitudeDeg`, `baseTempC`, `upperTempC`, `gddTarget`, `gddFraction`, `vernalizationFraction` and `photoperiodFactor` to `FieldObservation` and `get_field_status`; add a `lightThermalAlerts()` source to `buildObservation` naming `plant_field` as `enablingTool`; add a `get_planting_thermal_advice` read tool that projects GDD/flowering day for a proposed sowing date. Make `get_crop_guide` read the catalog GDD row.

## F-07 — Medium — observed GDD is the wrong accumulator

- **Evidence:** `buildObservation` copies `field.gddAccrued` (`observe.ts:679`), which `agronomy.ts:860` increments by `gdd` computed even for bare fields (`agronomy.ts:775-778`). `applyPlantCompletion` spreads the prior field (`crop-completion.ts:706-729`) so it is not reset at planting; annual harvest does not reset it (`:1123-1140`). The stand GDD that drives `stageForGdd` is `stand.gddAccrued` (`phenology.ts:290-295`), reset by `createCropStand` (`:140-185`).
- **Fix:** expose stand GDD/target/fraction in observations (preferred), or reset `field.gddAccrued` on planting and annual harvest and stop accruing it on bare fields. Add a regression test asserting observed GDD equals stand GDD after planting and after a season.

## F-08 — Medium — dead/duplicate phenology entry points

- **Evidence:** `advanceStandDayWithClimate` (`phenology.ts:666-716`) has zero callers; `advanceStandDay` (`:228-249`) is not called by the running season; `vernalizationFraction` (`:613`) and `daylightResponseFactor` (`:615`) are unused aliases. Live path: `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`. [[lat.md/testing#Golden runs]]
- **Fix:** delete the unused helpers/aliases or route them through the live path so there is one authoritative advance function; update [[lat.md/crops#Crop development]] and any code-ref backlinks accordingly (this audit does not modify `lat.md/`).

## F-09 — Critical — light-sensitive crop cannot mature in one scored season

- **Evidence:** winter wheat GDD target 1650, base 0 (`catalog/data/crops/winter_wheat.json:4-9`), maturity at 0.95×1650 ≈ 1568 (`crop-completion.ts:414-425`); planting window Aug 25–Oct 5 (`winter_wheat.json:11-19`) maps to run days ~178–219 in the March→February calendar (`core/calendar.ts:9`). Monthly-normal tMin/tMax (`weather.ts:72-89`) leave at most ~1250 thermal GDD from the earliest planting to day 365, further reduced by vernalization/photoperiod gating. Harvest requires `stage === 'mature'` (`crop-completion.ts:777-781`).
- **Effect:** even a correct light implementation could not monetise winter wheat within the 365-day benchmark. This is an analytical estimate from source constants (runtime probe blocked by EIO); confirm with a seeded driver once runtime is available.
- **Fix:** rebalance the target/window, add a vernalized spring-planted light-sensitive crop, or support cross-year carry-over within the scored horizon; add a seeded test that a light-sensitive planting reaches `mature` and is saleable by day 365.

## F-10 — Critical — no profitable seed and no light scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say economics need calibration and the checker enforces no profitability floor. The scripted driver plants only `corn_early`/`soybean` (`scripted.ts:22`); lifecycle drivers/scenario families ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/runner-scripts#Stress packs and scenario families]]) have no light scenario. [[lat.md/agent-readiness]]
- **Fix:** after F-01–F-09, add a seed-1 light-vs-control counterfactual asserting different flowering day/yield/NAV; rebalance fixed costs/yields and add a published profitability floor to `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); add a `sunlight_thermal_year` lifecycle driver publishing its score band. Verify a light-aware agent beats a naive planter via `createSession` + `invokeTool` on `--seed 1` once runtime probes are possible.

## F-11 — Info (verified working, no fix required)

- `gddForDay` base/upper cutoff and zero floor (`phenology.ts:188-208`); `stageForGdd` fraction bands (`:211-225`); `quarterlyCropGdd` four-tick cadence wired into `createAgronomySystem` (`agronomy.ts:468-496,721-730`); `advanceCropStandTick` GDD/stage/quality mutation (`phenology.ts:252-338`); stand settlement from true sowing day, base temp and catalog GDD target (`crop-completion.ts:633-668`); stage→quality/pest/harvest consequences and GDD-derived maturity/moisture (`:353-425,777-818`); work-order binding/activation ([[lat.md/tool-domains#Work-order tools]]); 1460-tick clock ([[lat.md/simulation#Phase clock]]); dual-basis scoring (`scoring.ts#scoreFarmRun`); `dayLengthHours` astronomy and `photoperiodFactor`/`vernalizationProgress` functions are individually correct even where unwired or narrowed.

## Recommended fix order

1. **F-01, F-02, F-03** — make solar radiation consequential and make day length/vernalization data-driven and bidirectional; without this the persona has no edge at all. Keep ungated crops byte-identical.
2. **F-04, F-05** — anchor latitude to the calibrated station and replace the chill proxy/integrate a real gate so the physics is defensible.
3. **F-06, F-07, F-08** — expose the whole light/thermal state through observations and alerts with enabling tools, fix the GDD number shown, and collapse duplicate advance paths.
4. **F-09** — make at least one light-sensitive crop able to mature and sell inside 365 days.
5. **F-10** — rebalance economics, enforce a profitability floor, and publish a light-strategy driver/counterfactual; verify seed-1 superiority once runtime probes are available.
