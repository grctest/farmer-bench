# Findings and fixes — wet-soil nitrogen loss farmer

Severity-ranked findings from a source-verified audit of the rainfall-driven nitrogen-loss operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; caller traces were cross-checked with a byte-level scan of all 324 readable `src/farmbench/**/*.ts` files. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available Bun binary (all three start: `node_modules/.bin/bun` 1.3.14, `/workspace/.tools/bun` and `/home/opencode/bun` 1.4.4; `bun src/farmbench/cli.ts --help` dies in `cli/commands/verify-run.ts` / `archive-run.ts`). No live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Denitrification's WFPS > 0.60 threshold is unreachable: per-phase `precipMm/4` and field-capacity-capped water keep WFPS ≤ 0.56 on every texture. | 3 |
| F-02 | **Critical** | `wetSpringRetention` never applied: no production caller supplies `fallPlan`; `fertilise_field` schema cannot express form/inhibitor/spring rain. | 3 |
| F-03 | High | `nitrogenProcessFlux` is computed then discarded; no tool, state field or alert exposes mineralization/denitrification/leaching. | 1, 2, 3, 5 |
| F-04 | High | `nutrientMassBalance` is test-only; no conservation check or reconciliation tool runs on a real season. | 5 |
| F-05 | High | Static `soil.saturation` (0.415–0.51) makes waterlogging yield stress and tile relief inert; soil-test waterlogging invalidation also unreachable (unit mismatch). | 1, 4 |
| F-06 | High | `dailyTileDrainageMm` has no production caller: tile changes trafficability but not the soil-water pool that drives N loss. | 4 |
| F-07 | Medium-High | Two uncalibrated, unreconciled mineralization paths (`activeOrganicNitrogenKgHa` curve and OM-percentage credit). | 2, 5 |
| F-08 | Medium | `ureaIncorporationEfficacy` rain-loss branch dead: `rainMmBeforeIncorporation` hardcoded to 0 at settlement. | 3 |
| F-09 | Medium | Observation/alert gaps: no saturation, ammonium, recent-rain, drainage-effect or N-loss view; trafficability-reason helper dead. | 1, 3, 4 |
| F-10 | **Critical** | No fixed seed profitable; no N-loss driver or counterfactual; loss-aware play cannot change the score. | 6 |
| F-11 | Info (works) | Mineralization pool mutation, N uptake → quality → yield, soil test + 7-day rain invalidation, `install_tile`, trafficability reopening, work-order settlement, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — denitrification threshold is physically unreachable

- **Evidence:** `dailyDenitrificationLossKgHa` (`src/farmbench/engine/soil.ts:665-697`) returns 0 when `waterFilledPoreSpace <= 0.6` (`:689`) and ramps as `((WFPS − 0.6)/0.4)²` (`:690`). It is called only from `updateSoilWithFlux` at `:391-395` with `transientWaterContent / soil.saturation`, where `transientWaterContent = min(saturation, (soil.waterMm + infiltrated)/1000)` (`:387-390`). `validateWaterInputs` caps `soil.waterMm <= fieldCapacityMm` (`:800-814`), and `infiltrated = min(precipMm, 50)` (`:350`); the only production caller passes `precipMm = localWeather.precipMm / 4` (`src/farmbench/engine/agronomy.ts:694-702`). Daily rain tops out near 12 mm (17 mm wet) because `rainIntensity = 4*(0.6+0.4*u2)/1.28` (`src/farmbench/engine/weather.ts:121-126,92`). Maximum WFPS: sand ≈0.30, sandy loam ≈0.33, loam ≈0.44, silt loam ≈0.42, clay loam ≈0.56, clay ≈0.52 — all below 0.60. `src/farmbench/validity/calibration.ts:1400-1413` waives the 0.60-vs-0.85 onset discrepancy but does not make it reachable.
- **Effect:** saturated warm soil removes exactly zero nitrate on every texture. The headline mechanic of the persona is inert; no amount of rainfall or warm weather changes denitrification loss.
- **Fix:** replace the capped pre-drain snapshot with true dynamic WFPS (`waterMm / (saturation * 1000)` plus an explicit transient ponding allowance above field capacity), or pass the full daily precipitation into one daily `updateSoilWithFlux` call instead of four `/4` phase calls. Let WFPS legitimately exceed 0.60 (and 0.85 for near-saturation) before drainage removes the excess. Add a seeded integration test that a heavy-rain warm day yields `nitrogenProcessFlux.denitrificationKgHa > 0` on at least one field texture, and reconcile the calibration band at `validity/calibration.ts:406-417` in the same change.

## F-02 — Critical — wet-spring retention never reaches an application

- **Evidence:** `wetSpringRetention` (`src/farmbench/engine/nutrient-timing.ts:32-50`) is reachable only through `fallNitrogenAssessment` (`src/farmbench/engine/nutrient-recommendations.ts:274-308`) inside `cornNitrogenRecommendation` (`:427-574`), which computes `fallAdjustedLbNPerAcre` only when `input.fallPlan` is present (`:513-524`). The only production call is `src/farmbench/tools/registry-work-orders.ts:610`: `cornNitrogenRecommendation({ previousCropId: 'corn' })` — no `fallPlan`, no `soilNitrateLbNPerAcre`, no `organicMatterPct`. A byte-level scan found no caller that supplies `fallPlan` (only the definition, `nutrient-recommendations.ts`, and validity tests). `input-schema-fallbacks.json` for `fertilise_field` exposes `growthStageAtApplication`, `incorporationPlanned`, `productId`, `rateLbPerAcre`, `uniformityPct` but no application date, soil temperature, inhibitor flag or spring precipitation. [[lat.md/nutrient-herd-detail#Timing and retention]]
- **Effect:** a wet spring never discounts retained N from an application; the agent cannot time around wet-spring retention through any tool argument.
- **Fix:** add `applicationDay`, `nitrogenForm`, `soilTempC`, `inhibitorUsed` and a state-derived `springPrecipMm` to the `fertilise_field` handler and schema, build a `FallNitrogenPlan`, call `fallNitrogenAssessment`, and apply the returned `retentionFactor` to the N actually written into `effectData` (gross up or reduce the rate). Return the retention factor and warnings in the tool result so the agent sees why the rate changed.

## F-03 — High — N-process flux computed then discarded

- **Evidence:** `SoilUpdateResult.nitrogenProcessFlux` (`src/farmbench/engine/soil.ts:72-76`) is populated at `:424-428`, but a byte-level scan found the symbol only in `soil.ts`. The sole production caller, `src/farmbench/engine/agronomy.ts:694-703`, reads `.soil` and drops `waterFlux`, `nutrientFlux` and `nitrogenProcessFlux` on the floor. No tool returns these numbers and `buildObservation` has no N-loss alert (`observe.ts:935-969`). [[lat.md/tools#Observations]]
- **Effect:** even the mineralization and leaching that do occur are invisible; the agent cannot attribute a pool change to weather.
- **Fix:** persist the three fluxes on a bounded per-field `nitrogenLedger` seam at the `agronomy.ts:694` call site, aggregate per-season totals, and publish them through `get_field_status` and `get_observation` (add a `nitrogenLossAlerts()` source to `observe.ts:935-969` with an `enablingTool`).

## F-04 — High — mass-balance helper is dead

- **Evidence:** `nutrientMassBalance` (`src/farmbench/engine/soil.ts:706-771`) appears only in `soil.ts` (definition) and `tests/unit/engine/soil.test.ts:86,93,112`; no production caller exists. `assertSoilState` / `validateNutrientPools` (`soil.ts:232-248,773-798`) check pool identity but not flux conservation. There is no `get_nitrogen_balance` tool or fallback-schema entry. [[lat.md/invariants#Invariant hub]]
- **Effect:** no season-level check that applied N equals uptake + export + losses + pool change; a silent drain would not fail closed.
- **Fix:** call `nutrientMassBalance(before, after, flux)` in the nightly agronomy close (or the soil invariant) and record the residual; add a `get_nitrogen_balance` tool with cumulative applied/uptake/export/mineralized/denitrified/leached terms and an alert when the residual exceeds a published tolerance.

## F-05 — High — static saturation drives every waterlogging gate

- **Evidence:** `SOIL_NITROGEN_BASELINES` pins `saturation` to 0.415–0.51 (`src/farmbench/engine/soil.ts:88-132`); `createSoil` copies it once (`:177-203`) and `updateSoilWithFlux` never recomputes it. `waterloggingStressFactor` returns 1 for ≤0.85 (`src/farmbench/engine/yield.ts:82-92`) yet `agronomy.ts:972-982` feeds it `soil.saturation`, so the penalty is always 1 and `drainedWaterloggingFactor` (`src/farmbench/engine/tile-drainage.ts:152-178`) never provides relief. The soil-test waterlogging invalidation compares `waterContentFraction = waterMm/1000` (≤0.26) with `0.9 * saturationFraction` (≥0.37) (`src/farmbench/engine/soil-test.ts:268-281`, fed by `field-work.ts:1522-1523`) — unreachable. [[lat.md/crops#Soil]]
- **Effect:** waterlogging never reduces yield, tile never helps through yield, and a soil sample taken on saturated ground is not flagged as waterlogged (only the >50 mm/7-day rule survives).
- **Fix:** compute dynamic WFPS at each gate (`waterMm / (saturation * 1000)` plus transient ponding); pass that into `waterloggingStressFactor`/`drainedWaterloggingFactor` at `agronomy.ts:976-981`, and compare `waterMm` against `0.9 * saturation * 1000` in `soil-test.ts:268-281`. Add regressions that a heavy-rain day flips both gates.

## F-06 — High — `dailyTileDrainageMm` has no production caller

- **Evidence:** `dailyTileDrainageMm` (`src/farmbench/engine/tile-drainage.ts:135-145`) appears only in its own file and `tests/unit/engine/agronomy-environment-depth.test.ts:335,618`. `install_tile` (`src/farmbench/tools/registry/field-work.ts:872-1013`) charges and sets `field.drainage`; `tileReopensField` is called at `agronomy.ts:789-799`; the only drainage-to-soil coupling is `controlledDrainageRetention` → `drainageRetentionFactor` (`agronomy.ts:698-701`) which *reduces* drainage and requires an explicit controlled outlet (`src/farmbench/engine/water-operations.ts:391-405`). [[lat.md/land-water#Drainage]]
- **Effect:** installing tile changes trafficability but not the soil-water pool that sets WFPS, denitrification and leaching; drainage cannot shift N-loss timing through the design coefficient.
- **Fix:** call `dailyTileDrainageMm(field.drainage, excessWaterMm)` inside the agronomy soil update (or add a `tileDrainageMm` input to `updateSoilWithFlux`) so installed capacity actually removes water. Add a seeded tiled-vs-untiled comparison of WFPS/leaching and surface `effectiveDrainageCoefficientMmPerDay` + today's drainage in `get_field_status`.

## F-07 — Medium-High — duplicate, uncalibrated mineralization paths

- **Evidence:** `dailyNitrogenMineralizationKgHa` (`src/farmbench/engine/soil.ts:614-662`, default rate 0.005, Q10 capped 2.5) draws from `activeOrganicNitrogenKgHa`, while `applyCropNutrientUptake` adds `max(0, OM − 3) * 0.125` kg/ha/day (`src/farmbench/engine/crop-nutrients.ts:214-219`) from `organicMatterPct` without drawing down any reservoir. Only the former has a calibration band (`src/farmbench/validity/calibration.ts:396-405`, `confidence: 'low'`), and no band reconciles the two.
- **Effect:** a high-OM field gets two independent N releases; a full mass balance (F-04) would not close; the agent cannot predict mineralization from either observable.
- **Fix:** derive one estimate — either feed `activeOrganicNitrogenKgHa` from OM and delete the `crop-nutrients.ts` credit, or remove the active-pool curve and calibrate the OM credit — and add a single full-season calibration band covering cumulative release.

## F-08 — Medium — urea rain-loss branch is hardcoded off

- **Evidence:** `ureaIncorporationEfficacy` applies a 0.55 factor when `rainMmBeforeIncorporation >= 15` (`src/farmbench/engine/nutrient-timing.ts:194-220,210-215`), but the settlement caller passes `rainMmBeforeIncorporation: 0` (`src/farmbench/engine/crop-operations.ts:197-204`), so unincorporated urea always receives 0.8. No tool surfaces the 15 mm threshold.
- **Effect:** broadcasting urea ahead of heavy rain has no extra N consequence, contrary to the retention/loss lens.
- **Fix:** compute rain in the 7 days before application from the same `fieldWeather` history used by `field-work.ts:1458-1484` and pass it at `crop-operations.ts:202`; include the resulting warning in the work-order result and an observation alert.

## F-09 — Medium — observation and alert gaps

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) exposes `soilWaterMm`, `soilTemperatureC`, `trafficable`, `soilNitrateKgHa` but no saturation/WFPS, ammonium, active organic N, recent rain, tile status or process flux; `buildObservation` has ~30 alert sources covering enterprises and work orders but none soil-N (`observe.ts:935-969`). `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`, alias `:342`) has no production caller. Working positives: `get_weather_forecast` publishes `precipMm` p10/p50/p90 (`src/farmbench/tools/registry/observe.ts:412-481`), and `soil_test` invalidates nitrate after >50 mm in 7 days (`soil-test.ts:283-295`). [[lat.md/tool-catalog#Observation and memory]] [[lat.md/weather#Forecasts]]
- **Effect:** the agent cannot perceive saturation or a loss event before/after it happens; only a level change in total N hints at loss.
- **Fix:** extend `FieldObservation` and `get_field_status` with the fields listed in F-03/F-05, restore `soilTrafficabilityReason` in status/rejection data, and add soil-N alerts with explicit `enablingTool` values.

## F-10 — Critical — no profitable fixed seed, no N-loss scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false`, `harvestedCropLots:1`; `scripts/check-reference-year.ts` checks NAVs/profit/lot counts but enforces no profitability floor ([[lat.md/validity-evidence#Baselines]]). `src/farmbench/runner/lifecycle-drivers.ts` has no nitrogen-loss driver. `README.md:3-7` states the shipped script is not reliably profitable and quality/yield factors are partial. With F-01/F-02 inert, no counterfactual could show a loss-aware advantage.
- **Effect:** the persona's success criterion — a profitable loss-aware season — is unreachable, and the benchmark cannot demonstrate that N-loss management matters.
- **Fix:** after F-01–F-08, add a `wet_soil_nitrogen_loss` lifecycle driver publishing process-flux totals and a score band, assert a loss-aware arm beats a naive one on seed 1, then rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates. Document calibration needs rather than inventing constants.

## F-11 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` reads (`src/farmbench/tools/registry/observability.ts:94,158-189`) and `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412-481`).
- `soil_test` creates a real priced record, posts to the ledger, and applies a nitrate credit (`src/farmbench/tools/registry/field-work.ts:676-866,793-824`); 7-day rain >50 mm invalidates nitrate (`src/farmbench/engine/soil-test.ts:283-295`).
- Mineralization genuinely mutates `activeOrganicNitrogenKgHa`, `ammoniumNitrogenKgHa` and `nitrogenKgHa` (`src/farmbench/engine/soil.ts:379-419`), written back by the agronomy tick (`agronomy.ts:694-703,858`).
- Fertilizer work-order settlement applies N to soil, posts a ledger entry, and folds split/incorporation efficacy into the applied rate (`src/farmbench/engine/crop-operations.ts:191-250`); `get_fertilizer_applications` returns completed applications (`src/farmbench/tools/registry/observe.ts:525-530`).
- N uptake reaches stand quality and therefore harvest yield (`src/farmbench/engine/crop-nutrients.ts:226-239`; `agronomy.ts:1147-1149`; `phenology.ts:344,450-503`).
- `install_tile` charges and sets real drainage state (`field-work.ts:872-1013`); `tileReopensField` reopens saturated fields (`agronomy.ts:789-799`); controlled-outlet retention reduces drainage (`agronomy.ts:698-701`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`; [[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — make saturated warm soil actually denitrify and make wet-spring retention actually change an application; without these there is no strategy to audit.
2. **F-05, F-06** — switch waterlogging gates to dynamic WFPS and wire `dailyTileDrainageMm` into the soil-water balance so drainage changes loss timing.
3. **F-03, F-04, F-09** — persist and publish the process fluxes, close the mass balance, and expose saturation/reason/flux through tools and alerts so an agent can perceive and reconcile the loop.
4. **F-07, F-08** — consolidate the two mineralization paths under one calibration band and make urea rain-loss respond to real pre-application rain.
5. **F-10** — add a nitrogen-loss driver/counterfactual, rebalance economics, enforce a profitability floor, and verify a loss-aware agent beats a naive planter on seed 1 once runtime probes are available.
