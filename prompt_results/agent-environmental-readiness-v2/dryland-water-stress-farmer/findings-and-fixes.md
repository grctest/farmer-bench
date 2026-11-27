# Findings and fixes — dryland water-stress farmer

Original v2 source audit. All section-4 symbols were opened in the current tree and callers traced; runtime dispatcher probes were blocked by injected `EIO reading src/**` faults on every available Bun binary, so behavioral conclusions are source-verified and profit uses the committed reference artifact. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| D-01 | **High** | No dryland lifecycle driver, scenario or flowering-vs-vegetative counterfactual; seed 1 unprofitable, so drought timing cannot change published NAV. | 7 |
| D-02 | Medium-High | ETm is generic `et0/4` with no stage/crop coefficient; stage sensitivity only scales the Ky numerator. | 3, 4 |
| D-03 | Medium-High | No moisture-aware stand sizing; population is a seed-rate ratio with no field-water input. | 1, 4 |
| D-04 | Medium | No ET/water-stress magnitude in observation; the alert's "check irrigation" advice is wrong for a rainfed persona; 7-day forecast cap. | 1, 3 |
| D-05 | Medium | Drought event remains generic (`trigger: 'weather'`, 0.12, 28 ticks) rather than tied to calibrated `severe_drought` bands. | 5 |
| D-06 | Low | Dead `waterStressFactor` alias duplicates the live `soil.ts#waterStress` concept. | 4 |
| D-07 | Info (works) | Real daily water balance, gamma precipitation, ungated Ky overlay, stage telemetry + alert, harvest→cash/NAV, rainfed isolation. | 2–6 |

## D-01 — High — no dryland strategy benchmark; seed 1 unprofitable

- **Evidence:** `runner/lifecycle-drivers.ts:48-70,96-235` has no dryland/water-stress driver; `runner/scenario-library.ts` has no dryland scenario. `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents = -470673` / `profitable:false`, seeds 2/3 positive; `scripts/check-reference-year.ts:12-55` verifies flags but imposes no all-seed profitability floor. [[lat.md/runner-scripts#Lifecycle drivers]] [[lat.md/scoring#NAV and outcomes]]
- **Why it blocks:** even a correct stage-aware rainfed plan has no published band proving it beats a naive planter, and the example seed cannot clear break-even.
- **Fix:** add a `dryland_water_stress` driver + scenario with a NAV band and a flowering-vs-vegetative dry-spell counterfactual; rebalance seed-1 fixed costs/yields or publish a calibrated-seed floor.

## D-02 — Medium-High — ET demand is not stage-specific

- **Evidence:** ETa and ETm use the same per-phase demand: `updateSoilWithFlux` receives `et0Mm = localWeather.et0Mm × (drought ? 1.5 : 1) / 4` (`agronomy-field-weather.ts:204-205`) and `etWaterQualityFactor` uses `etPotentialMm = localWeather.et0Mm × (drought ? 1.5 : 1) / 4` (`agronomy.ts:1143`). `WATER_STRESS_KY` is stage-keyed (`yield.ts:167-254`) but no crop coefficient keys ETm by `waterStressStageFor`. [[lat.md/crops#Yield and harvest]]
- **Why it blocks:** "ET deficit relative to crop water demand at each growth stage" is only half implemented — flowering does not demand more water, it only suffers a larger Ky multiplier.
- **Fix:** compute ETm as `et0 × Kc(stage)` using the existing `waterStressStageFor` mapping; verify equal soil moisture at two stages yields different bushels and keep the `Math.min(legacy, Ky)` clamp.

## D-03 — Medium-High — stand sizing ignores stored moisture

- **Evidence:** `populationFactor = min(1, seedUnits / (seedRate.quantity × field.acres))` (`registry-work-order-planting.ts:447-448`), stored in `effectData` (`:512,713`) and frozen into the stand (`crop-completion.ts:646`). A caller override exists (`:1004-1023`) but no `field.soil.waterMm` term or moisture-derived recommendation; `emergedPlantsPerAcre` appears only post-crusting (`observe-views.ts:1274-1276`). [[lat.md/tool-domains#Work-order tools]]
- **Why it blocks:** the persona's "plant and size stands to match stored moisture" has no lever at sowing.
- **Fix:** add a moisture-aware seed-rate advisory (as a bounded population ratio) with an `enablingTool` in observation; optionally add an `emergedPlantsPerAcre` target seam validated by the existing `(0.2,1.5]` invariant.

## D-04 — Medium — deficit not observable in water units; wrong alert advice

- **Evidence:** `FieldObservation` (`observe.ts:124-192`) has `soilWaterMm`, `rainMmLast48h`, `etDeficitFactor`, `waterStressKyStage` but no `waterStress`, `etActualMm`, `etPotentialMm`, `etDeficitMm`. The alert at `observe-alerts.ts:868-879` says "check irrigation" even for rainfed fields. `get_weather_forecast` caps `days` at 7 (`registry/observe.ts:421-441`). [[lat.md/tool-catalog#Observation and memory]]
- **Why it blocks:** the agent cannot perceive a building deficit before the 0.85 threshold or attribute a yield drop to drought vs heat.
- **Fix:** add the ET/water-stress units to `FieldObservation` and `buildObservationContext` (`observe-views.ts:1267-1304`), add a stage-water-risk alert with a rainfed `enablingTool`, and expose a longer-horizon dry-spell outlook.

## D-05 — Medium — drought event not tied to calibrated severity

- **Evidence:** `catalog/data/events/events.json` drought row: `trigger: 'weather'`, `annual_probability: 0.12`, `duration_ticks: 28`; `CALIBRATED_EXTREMES.severe_drought` (`calibrated-weather.ts:305-310`) has a 1-in-10 interval and 0.4–0.6 yield band but is not the event source. Precipitation amounts *are* gamma-generated (`weather.ts:348-352`).
- **Why it blocks:** dry-spell frequency/length/intensity are partly provisional, so the strategy may never face a representative drought on a fixed seed.
- **Fix:** derive drought probability/duration from the calibrated band while keeping the `weather` RNG stream isolated; add a fixed-seed assertion that a post-planting low-soil-water window occurs.

## D-06 — Low — duplicate water-stress abstraction

- **Evidence:** `yield.ts#waterStressFactor:89-94` and alias `waterStress` (`:152`) are exported only through `public/engine.ts:904`, `public/engine-production.ts:117`, with no production caller; the live rainfed path calls `soil.ts#waterStress:565-572` (`agronomy.ts:1141`).
- **Why it blocks:** two similarly named concepts invite wiring the wrong one.
- **Fix:** delete the unused alias or re-route `agronomy.ts:1141` through a single canonical API.

## D-07 — Info (verified working, no fix required)

- Real water balance stepped every phase: `soil.ts#updateSoilWithFlux:466-549`, `agronomy-field-weather.ts:203-209`, `agronomy.ts:615-651` (1460 ticks/year).
- Gamma precipitation now live: `weather.ts:348-352`.
- Ky overlay ungated and stage-keyed: `agronomy.ts:107-133,1138-1154`, `yield.ts:167-254`; telemetry and alert: `agronomy.ts:1150-1182`, `observe-views.ts:1298-1303`, `observe-alerts.ts:868-879`.
- `get_field_status` registered: `registry/observability.ts:181-190`; `get_soil_report`/`get_weather_forecast` live (`lat.md/tool-catalog#Observation and memory`).
- Harvest→quality→bushels→lot→cash→NAV: `phenology.ts:371-408,595-643`, `crop-completion.ts:815-868`, `scoring.ts#scoreFarmRun:718`.
- Rainfed isolation: no water tool mutates an un-irrigated field; the clamp at `agronomy.ts:124-132` prevents any improvement.

## Resolved since the prior audit (verified in current source)

- Ky ET overlay is no longer irrigation-gated: `agronomy.ts#etWaterQualityFactor:107-133` (prior audit called it irrigation-gated at old `:107-114`).
- `WATER_STRESS_KY`, `kyForCropStage`, `waterStressStageFor` now have live callers: `agronomy.ts:116,126-131,1150-1154` (previously only `scripts/calibration-report.ts`).
- `gammaPrecipMm`/`PRECIPITATION_GAMMA` now drive generation: `weather.ts:348-352` (previously unused).
- `get_field_status` is a real registered tool: `registry/observability.ts:181-190` (previously a stale fallback entry only).
- ET deficit is observable through `etDeficitFactor`/`waterStressKyStage` and an alert: `observe-views.ts:1298-1303`, `observe-alerts.ts:868-879`.
- Profitability flags are bidirectionally checked with a published floor: `scripts/check-reference-year.ts:12-55`; seed 1 still unprofitable (D-01).

## Recommended fix order

1. **D-02** — make ETm stage/crop-specific; this completes the defining mechanic now that the Ky path is live.
2. **D-03, D-04** — add moisture-aware sizing and ET/water-stress observations with rainfed-correct alerts, so the agent can act and perceive before yield is lost.
3. **D-05** — tie drought events to calibrated severity bands.
4. **D-01** — add the dryland driver/counterfactual and rebalance seed-1 economics.
5. **D-06** — collapse the duplicate water-stress alias; preserve D-07 as the regression baseline.
