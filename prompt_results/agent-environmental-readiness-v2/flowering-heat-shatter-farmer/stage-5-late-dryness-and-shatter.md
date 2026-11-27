# Stage 5 — Late dryness and shatter

**Functional calibrated shatter curves now reach the harvest factor; no pre-harvest risk signal exists.** Late dry weather reduces standing crop before harvest through one canonical path, but the agent cannot see the risk building.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` documents `shatterLossFactor` and calibrated drydown bands; `lat.md/crops.md#Yield and harvest` expects weather losses at harvest; the persona watches late-season dryness for shatter risk.

## What works

- `shatterLossFactor` (`timing-curves.ts#shatterLossFactor:478-492`) is now called from harvest settlement for grains, and `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:467-477`, 0.5 bu/ac per point below 11 % moisture) is called for soybean (`crop-completion.ts:849-862`).
- The generic wet/delay loss is kept but with `dryShatterMoisturePct: 0` to avoid double counting (`crop-completion.ts:835-848`), so there is one canonical dry-shatter path.
- `shatterLossPct` is recorded in harvest result data (`crop-completion.ts:1160-1161`), and `harvestedYieldPerAcre` multiplies by `calibratedShatterFactor` (`:864-868`), so standing bushels really fall.

## What is broken / missing for an AI agent

- No pre-harvest shatter observation: `FieldObservation` has no `grainMoistureEstimatePct`, `daysPastMaturity` or `shatterRiskPct` (`observe.ts:124-192`), and `environmentalReadinessAlerts` has no shatter/drydown source (`observe-alerts.ts:738-880`). The agent only learns the loss after harvest.
- `get_field_status` advertises a "seven-day predicted harvest moisture" (`registry/observability.ts:189`), but this does not extend to a season-scale drydown/shatter outlook.
- `soybeanEmcMoisturePct` and `calibratedDrydownRatePctPerDay` (`calibrated-weather.ts:422-465`) remain unwired helpers, so low-humidity drydown acceleration is not modelled; the shatter curve uses an estimated harvest moisture from `estimateHarvestMoisture` instead.
- `scripts/calibration-report.ts:85,475` still calls the legacy `shatterLossFactor` in a way that does not mirror the harvest path's soybean branch.

## How to fix

Add `grainMoistureEstimatePct`, `daysPastMaturity` and `shatterRiskPct` to `FieldObservation`/`buildObservationContext` with a `shatterAlerts()` source naming `harvest_field` as `enablingTool`. Wire the calibrated drydown/EMC helpers into `estimateHarvestMoisture` so dry, low-RH weather accelerates moisture drop, and align the calibration report with the canonical harvest function. Add a seeded delayed-dry-harvest test asserting fewer bushels through `shatterLossFactor`/`soybeanShatterBushelsPerAcre`.

Citations: [[lat.md/crops#Planting timing and weather losses]], [[lat.md/crops#Yield and harvest]], [[lat.md/tool-catalog#Observation and memory]].
