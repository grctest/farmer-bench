# Findings and fixes — flowering-heat / shatter farmer

Original v2 source audit. All section-4 symbols were opened in the current tree and callers traced; runtime dispatcher probes were blocked by injected `EIO reading src/**` faults on every Bun binary, so behavioral conclusions are source-verified and profit uses the committed reference artifact. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| H-01 | **High** | No anthesis heat/shatter observation or steering: 7-day forecast cap, flat flowering projection, no `plantingDay` tool arg, no shatter/deathCause read. | 1–3, 5, 6 |
| H-02 | **High** | Calibrated fatal heat is physically rare: kill gate needs ≥38 °C for 2 days and 35 °C flowering heat needs rare heat spikes. | 4 |
| H-03 | **High** | No heat/shatter lifecycle driver, scenario or counterfactual; seed 1 unprofitable, so the edge cannot move published NAV. | 7 |
| H-04 | Medium-High | Pre-loss heat alert and post-hoc-only loss attribution; agent cannot see risk before the quality hit. | 1, 4, 6 |
| H-05 | Medium | Calibration report still exercises dead legacy curves (`floweringHeatFactor`, `shatterLossFactor`), implying false coverage. | 4, 5 |
| H-06 | Medium | Calibrated drydown/EMC helpers remain unwired; shatter uses estimated moisture rather than low-RH EMC tracking. | 5 |
| H-07 | Low | Dead/duplicate heat paths (`floweringHeatFactor`, `advanceStandDayWithClimate`) and stale `agronomy.ts.new`. | 2, 4 |
| H-08 | Info (works) | GDD→flowering, wired calibrated heat curve + hot-day counter + kill gate, wired shatter curves, harvest→bushels→lot→cash→NAV, replant of failed stands. | 2–6 |

## H-01 — High — no observation or steering of anthesis heat/shatter

- **Evidence:** `FieldObservation` (`observe.ts:124-192`) has `predictedFloweringDay`/`floweringHotDays` but no `gddTarget`, `gddToFlowering`, `forecastMaxTempCAtFlowering`, `grainMoistureEstimatePct`, `shatterRiskPct` or `deathCause` (though `gddToFlowering`/`forecastMaxTempCAtFlowering` are accepted fallback keys at `input-schema-fallbacks.ts:115-117,583-585`). `get_weather_forecast` caps days at 7 (`registry/observe.ts:429-441`). No `plantingDay` on planting tools — the key is consumed only by `get_replant_advice` (`registry/observability.ts:1267-1307`) — and settlement hardcodes `completedClock.day` (`crop-completion.ts:641`). No shatter alert in `observe-alerts.ts:738-880`. [[lat.md/tool-domains#Schema fallbacks]]
- **Why it blocks:** the agent can neither aim anthesis at a favourable window nor see shatter/heat risk before the loss is applied.
- **Fix:** add the missing observation fields with an `enablingTool`, a heat-at-flowering forecast at the projected date, a >7-day outlook, and a bounded `plantingDay` argument on planting work orders carried into `createCropStand`; echo projected flowering day in the result.

## H-02 — High — calibrated fatal heat effectively unreachable

- **Evidence:** kill gate at `agronomy.ts:1109-1121` requires `tMaxC >= FLOWERING_HEAT_RULES[group].thresholdC + 3` (≥38 °C corn) and `floweringHotDays >= max(2, minimumHotDays)`. July tMax normal 30 °C (`weather.ts:156-173`); persistence max ~3.9 °C (`persistentTemperatureOffset:1373-1395`), noise ±1 °C, heat spike +5–9 °C at 5 %/day (`:1031-1046`). Catalog `upper_c = 30` for corn/soybean. Year-zero heat regime probability 0.08 (`catalog/data/climate/regimes.json`). [[lat.md/weather#Climate regimes]]
- **Why it blocks:** "is it fatal at extreme heat?" is yes in code, but on ordinary seeds the calibrated anthesis band is essentially never exercised, so the persona's edge cannot distinguish plans.
- **Fix:** raise summer temperature variability, lower the kill threshold into the 35 °C band with documented hot-day counts, or wire a catalogued heat-dome event into the flowering curve so a triggered extreme guarantees the band. Add a seeded flowering-heat scenario assertion.

## H-03 — High — no heat/shatter benchmark; seed 1 unprofitable

- **Evidence:** no heat/shatter driver in `LifecycleDriverId` (`runner/lifecycle-drivers.ts:48-70`) or scenario ids (`runner/scenario-library.ts`); `docs/reference/scripted-year-baseline.json` seed 1 −470,673 / `profitable:false`, seeds 2/3 positive; `scripts/check-reference-year.ts:12-55` verifies flags but no all-seed floor. [[lat.md/runner-scripts#Lifecycle drivers]] [[lat.md/scoring#NAV and outcomes]]
- **Why it blocks:** no published band rewards dodging heat/shatter, and the example seed cannot clear break-even.
- **Fix:** add `flowering_heat_shatter` driver + paired early/late × timely/delayed counterfactual with a NAV band; rebalance seed-1 economics or publish a calibrated-seed floor.

## H-04 — Medium-High — loss is visible only after it is applied

- **Evidence:** the flowering-heat alert requires `floweringHotDays >= 2` (`observe-alerts.ts:846-857`), i.e. after `floweringHeatYieldFactor` has already reduced `thermalQuality` (`agronomy.ts:1033-1038,1204-1208`). `deathCause` is written at `agronomy.ts:1130` but never read by observation or tools. [[lat.md/tool-catalog#Observation and memory]]
- **Why it blocks:** the agent learns about heat damage and stand death too late to replant or adjust harvest timing with full information.
- **Fix:** add a pre-loss heat-risk alert keyed to the forecast at the projected flowering day and surface `deathCause`/`heatLossPct` in observation and harvest results.

## H-05 — Medium — false coverage from the calibration report

- **Evidence:** `scripts/calibration-report.ts:82,85,475-477` imports/exercises legacy `floweringHeatFactor` and `shatterLossFactor`, while the wired functions are `floweringHeatYieldFactor` (`agronomy.ts:1033`) and the harvest-path shatter branch (`crop-completion.ts:849-862`).
- **Why it blocks:** validation can pass while the season uses different curves, the exact advisory-only-helper failure mode in [[lat.md/agent-readiness#Agent readiness audits]].
- **Fix:** point the report at the canonical wired exports and add a production-call guard so published loss helpers must have a caller in `src/farmbench/engine/`.

## H-06 — Medium — drydown/EMC helpers unwired

- **Evidence:** `calibratedDrydownRatePctPerDay` and `soybeanEmcMoisturePct` (`calibrated-weather.ts:422-465`) have no production callers; harvest moisture comes from `estimateHarvestMoisture` (`crop-completion.ts:827-833`), and dry shatter uses `soybeanShatterBushelsPerAcre` on that estimate (`:858-860`). [[lat.md/crops#Planting timing and weather losses]]
- **Why it blocks:** low-humidity accelerated drydown — a core late-dryness driver — does not reach shatter risk.
- **Fix:** wire the EMC/drydown helpers into `estimateHarvestMoisture` using field humidity/VPD, keeping stream isolation and a seeded delayed-harvest assertion.

## H-07 — Low — dead/duplicate heat paths

- **Evidence:** `floweringHeatFactor` (`timing-curves.ts:235-242`) is called only by `scripts/calibration-report.ts`; `advanceStandDayWithClimate`/`advanceStandDay` (`phenology.ts:294-315,735-785`) are not in the live season; stale `src/farmbench/engine/agronomy.ts.new` is excluded by `tsconfig.json#include`.
- **Why it blocks:** multiple paths invite wiring the wrong curve.
- **Fix:** delete or delegate the duplicates to the canonical functions and remove `agronomy.ts.new`.

## H-08 — Info (verified working, no fix required)

- GDD stages reach flowering: `phenology.ts#stageForGdd:276-291`, `advanceCropStandTick:356-365`.
- Calibrated flowering heat is wired: `agronomy.ts:1022-1038,1109-1121,1204-1208`; `timing-curves.ts:436-478`; `crop-zones.ts#floweringHeatGroup:1182-1205`.
- Calibrated shatter is wired: `crop-completion.ts:835-868`; `calibrated-weather.ts#soybeanShatterBushelsPerAcre:467-477`.
- `floweringHotDays`/`predictedFloweringDay` observed and alerted: `observe-views.ts:1292-1297`; `observe-alerts.ts:846-857`.
- Heat-killed stands carry `deathCause:'heat'` and are replantable; harvest settles graded lots from `cumulativeQuality` (`crop-completion.ts:786-868`); dual-basis NAV intact (`scoring.ts#scoreFarmRun:718`).

## Resolved since the prior audit (verified in current source)

- Calibrated flowering-heat curve is no longer dead: `floweringHeatYieldFactor` imported and called at `agronomy.ts:79-80,1033-1038` with a persisted `floweringHotDays` counter (prior audit found zero callers).
- Stage-name trap resolved: `floweringHeatGroup` (`crop-zones.ts:1182-1205`) supplies the calibration stage string (`VT_R1`/`R1_R2`/`anthesis`) to the function, so `stageForGdd`'s `'flowering'` no longer blocks it.
- Kill gate now uses calibrated threshold + hot-day count instead of a flat `upperTempC + 6`: `agronomy.ts:1109-1121`.
- `shatterLossFactor` and `soybeanShatterBushelsPerAcre` now have production callers: `crop-completion.ts:87,849-862` (prior audit found only `scripts/calibration-report.ts`).
- `predictedFloweringDay` is derived and published: `phenology.ts:12-33,227-230`, `observe-views.ts:1295-1297`; flowering-heat alert exists: `observe-alerts.ts:846-857`.
- Profitability flags are bidirectionally checked with a published floor: `scripts/check-reference-year.ts:12-55`; seed 1 remains unprofitable (H-03).

## Recommended fix order

1. **H-01** — expose heat/shatter risk and an anthesis steering lever; no mechanic can be played blind.
2. **H-02** — make the calibrated extreme reachable on a seeded scenario so 35 °C anthesis heat is exercised.
3. **H-04, H-06** — pre-loss alerts and calibrated drydown/EMC wiring; preserve H-08 as the regression baseline.
4. **H-05, H-07** — collapse duplicate curves and point the calibration report at the canonical implementations.
5. **H-03** — add the heat/shatter driver + counterfactual and rebalance seed-1 economics; re-probe with working runtime.
