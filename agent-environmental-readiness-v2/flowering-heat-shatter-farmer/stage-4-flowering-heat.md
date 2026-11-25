# Stage 4 — Flowering heat

**Wired and functional for moderate heat; the calibrated fatal extreme is effectively unreachable on ordinary seeds.** A hot day during flowering now cuts grain set through a stage-specific factor; the binary kill exists but needs temperatures the weather generator rarely produces.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` documents `floweringHeatFactor`/`floweringHeatYieldFactor` and stage-specific heat loss; `lat.md/weather.md` covers temperature extremes; the persona asks whether heat at anthesis is fatal at extremes.

## What works

- `FLOWERING_HEAT_RULES` publishes corn `>35 °C` at `VT_R1` 5–10 %/day (midpoint 7.5), soybean `>35 °C` for 4 days at `R1_R2` 3 %/day, small grains `>32 °C` at anthesis 4 %/day (`timing-curves.ts#FLOWERING_HEAT_RULES:429-454`).
- `floweringHeatGroup` maps catalog crop ids (incl. `corn_early`, `winter_wheat`, `barley`, `oats`) to those calibration stages (`crop-zones.ts:1182-1205`), so the prior stage-vocabulary mismatch is resolved.
- The live agronomy tick increments `floweringHotDays` at Night when `tMaxC > rule.thresholdC`, calls `floweringHeatYieldFactor` and folds the result into `thermalQuality` before `advanceFieldCrop` (`agronomy.ts:1022-1038,1204-1208`). The counter persists on the stand (`floweringHotDays` field, `phenology.ts:102-103`) and is observed (`observe-views.ts:1292-1294`).
- The kill gate now uses `FLOWERING_HEAT_RULES[group].thresholdC + 3` and `max(2, minimumHotDays)` (`agronomy.ts:1109-1121`), writes `deathCause: 'heat'` (`:1130`) and the stand is replantable.

## What is broken / missing for an AI agent

- Corn needs ≥38 °C for ≥2 hot days to kill. July normal tMax is 30 °C (`weather.ts:156-173`); persistence adds at most ~3.9 °C (`persistentTemperatureOffset:1373-1395`), daily noise ±1 °C and heat spikes +5–9 °C at 5 %/day (`applyClimateRegime:1031-1046`). Without a heat climate regime (year-zero heat has 8 % catalogue probability), consecutive ≥35 °C days require consecutive heat spikes — effectively unreachable on an ordinary fixed seed. The calibrated 35 °C moderate-heat curve is reachable only on spike days.
- The alert fires only after `floweringHotDays >= 2` (`observe-alerts.ts:846-857`), i.e. after the first loss is already applied to `thermalQuality`.
- `deathCause` is stored but never surfaced through `FieldObservation`, so a heat-killed stand is indistinguishable from a frost/drought kill to the agent.
- `scripts/calibration-report.ts:82,85,477` still exercises legacy `floweringHeatFactor` rather than the wired `floweringHeatYieldFactor`, giving false coverage.

## How to fix

Either raise summer temperature variability / lower the kill threshold into the calibrated 35 °C band with documented hot-day counts, or gate a heat-dome event into the flowering curve so a catalogued extreme guarantees the band. Publish `deathCause` and a pre-loss heat-risk forecast (stage 1). Point `scripts/calibration-report.ts` at the canonical wired function and add a seeded flowering-heat counterfactual (35 °C vs control) asserting fewer bushels.

Citations: [[lat.md/crops#Planting timing and weather losses]], [[lat.md/weather#Climate regimes]], [[lat.md/events-markets#Events]].
