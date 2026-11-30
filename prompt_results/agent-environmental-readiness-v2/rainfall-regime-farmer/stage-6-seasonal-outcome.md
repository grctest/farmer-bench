# Stage 6 — Seasonal outcome

Yield and marketing settlement must reflect realized water, not just the forecast.

## What works
Realized daily rain reaches soil water through `settleFieldWeatherAndSoil` and `updateSoilWithFlux` (`src/farmbench/engine/agronomy-field-weather.ts:266-272`), and settled yield uses `yieldPotentialPerAcre × cumulativeQuality` with stage-weighted ET deficits (`src/farmbench/engine/yield.ts`, `lat.md/crops.md#Yield and harvest`). Harvest creates graded lots (`harvest.ts#harvestToInventory`) and NAV is recomputed by `scoreFarmRun` (`lat.md/enterprise-economics`).

## What is broken or missing for an agent
No tool attributes a settled yield difference to the realized rain regime versus the forecast; the agent sees the outcome but not a regime attribution. This is an observability gap rather than a broken settlement path.

## Fix
Publish a bounded `regimeOutcomeAttribution` on the season summary, derived from realized season precipitation and the anchor gap already computed in `observe-views.ts:1613-1619`.

## Evidence
[S] source-verified; no golden/reference regeneration performed [A].

## Renewal (current source)

Stage is functional: realized rain reaches soil water via `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts`) and settled yield uses `yieldPotentialPerAcre × cumulativeQuality` with stage-weighted ET deficits (`yield.ts`). The only residual is observability — no `regimeOutcomeAttribution` field attributes the settled difference to regime.
