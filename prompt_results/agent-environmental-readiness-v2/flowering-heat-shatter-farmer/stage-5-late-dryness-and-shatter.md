# Stage 5 — Late dryness and shatter

**Verdict: Functional.** Late-season weather drives harvest moisture, and `shatterLossFactor` converts dryness plus harvest delay into a real bushel loss before settlement; soybean uses its own calibrated shatter curve.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` lists `shatterLossFactor` among graded weather losses; `lat.md/validity#Calibration and performance` keys drydown bands to named tests.

## Traced caller chain

`crop-completion.ts#estimateHarvestMoisture:551-620` (uses `dailyWeather` over maturity→harvest days, RH and `calibratedFieldDrydownRate`) → `shatterLossFactor(harvestMoisturePct, daysDelayed)` (`timing-curves.ts:677-691`) or `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:471-481`) → `calibratedShatterFactor` → `harvestedYield(..., (1-harvestLossPct/100) × calibratedShatterFactor, 1)` (`crop-completion.ts:1635-1666`).

## What works (source-verified)

- `shatterLossFactor` is zero-loss at `daysDelayed === 0` and otherwise scales with dryness `max(0, 20 − moisturePct)/20` and days delayed (`timing-curves.ts:688-691`).
- Soybean shatter is priced from `CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct = 11` and `0.5 bu/ac per % below` (`calibrated-weather.ts:410-422,471-481`), converted to a bounded factor (`crop-completion.ts:1650-1659`).
- Harvest moisture genuinely depends on weather: rain and humidity slow drydown, warm/dry conditions accelerate it (`crop-completion.ts:607-620`), so late dryness lowers moisture and raises shatter.

## What is broken / missing for an AI agent (source-verified)

- Harvest moisture uses raw `dailyWeather` (`crop-completion.ts:609`) rather than `weatherForRunDay`, so a persisted heat/drought regime is invisible to drydown and shatter — a divergence from the weather authority used by agronomy (`agronomy.ts:786-791`).
- No tool exposes a pre-harvest `shatterRiskPct` or projected harvest moisture; the agent learns the loss only after booking harvest.
- Produce handling classes bypass grain moisture and shatter entirely (`crop-completion.ts:1630,1647-1648`), which is intentional but should be stated in the observation.

## How to fix

Use `weatherForRunDay` in `estimateHarvestMoisture` so regime-aware weather governs drydown; publish projected harvest moisture and `shatterRiskPct` in `FieldObservation` with `enablingTool: 'harvest_field'`; add a dry-vs-humid late-season counterfactual band.
