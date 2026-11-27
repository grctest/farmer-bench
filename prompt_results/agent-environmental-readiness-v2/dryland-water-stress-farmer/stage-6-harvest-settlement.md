# Stage 6 — Harvest settlement

**Functional.** The water-stress multiplier is accumulated in stand quality and converted into harvested bushels, graded lots, cash and NAV at settlement.

## Design intent

`lat.md/crops.md#Yield and harvest` describes stress factors flowing into `yieldPotential`/`harvestedYield` and graded inventory; `lat.md/scoring.md#NAV and outcomes` defines the terminal mark.

## What works

- `waterQuality` from `etWaterQualityFactor` is sampled each tick into the quality accumulator and averaged into daily quality (`phenology.ts#addQualitySample:512-560`, `#meanDailyQuality:563-582`), then folded by crop-specific sensitivities into `dailyQualityProduct:410-449` and `seasonQualityIndex:609-643`.
- Nightly growth uses `growthSufficiency = min(waterQuality, nutrientQuality, thermalQuality, pestQuality, physicalQuality, managementQuality)` (`phenology.ts:389-404,595-607`), so a low water channel also slows biological accumulation.
- Harvest derives yield from `yieldPotentialPerAcre × cumulativeQuality` (`crop-completion.ts:815-816`) and applies handling/shatter factors to produce `harvestedYieldPerAcre` (`:864-868`), then mints a graded inventory lot and settles nutrients.
- The scripted driver dries/hauls and calls `sell_spot` on the graded lot, so bushels become cash; `scoreFarmRun` (`scoring.ts#scoreFarmRun:718`) marks inventory, cash and receivables into dual-basis NAV. `docs/reference/scripted-year-baseline.json` records one harvested crop lot per reference seed.

## What is broken / missing for an AI agent

- No harvest result exposes how much yield was lost specifically to water stress (the water channel is buried in the season quality index), so the agent cannot attribute a profit shortfall to drought timing vs heat/pests.
- `etDeficitFactor` is a per-field snapshot on the stand, not a season-integrated drought-loss total; the agent cannot reconcile a season's ET deficits against the final bushels.
- Profit attribution is further obscured by the seed-1 calibration gap (stage 7).

## How to fix

Add a season-integrated water-loss accumulator to `DailyQualityRecord`/stand telemetry (e.g. `droughtLossPct`) and echo it in harvest result data + observation, so the agent can see that a flowering-stage deficit reduced bushels. Keep the canonical `yieldPotential × cumulativeQuality` settlement unchanged.

Citations: [[lat.md/crops#Yield and harvest]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/events-markets#Markets and prices]].
