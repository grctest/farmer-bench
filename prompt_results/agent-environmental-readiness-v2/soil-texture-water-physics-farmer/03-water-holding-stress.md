# Stage 3 - Water holding and stress onset

Goal: plant-available water between field capacity and wilting point drives real stress.

Status: **works, with a High mass-balance defect in the holding model.**

## What works

- Available water is exactly the texture-derived span: `waterStress` is
  `1 - (waterMm - WP) / (FC - WP)` clamped to [0,1] (`src/farmbench/engine/soil.ts:667`-`677`),
  and persisted water is bounded to `[WP, FC]` by `assertSoilState` (`soil.ts:247`-`262`).
- Stress reaches yield through the live path: `etWaterQualityFactor`
  (`src/farmbench/engine/agronomy.ts:179`) returns
  `min(legacyWaterQuality, ET-deficit factor from the Ky table)`, and the ET-deficit path is
  `etDeficitYieldFactor` (`lat.md/crops.md#Yield and harvest`). `waterStressKyDiagnostics`
  publishes the Ky used (`agronomy.ts:202`-`213`).
- The field observation publishes `fieldCapacityMm`, `wiltingPointMm`, `soilWaterMm` and
  `solarMjToday` (`src/farmbench/engine/observe-views.ts:3045`-`3046`), so the agent can
  compute available-water fraction itself.
- Irrigation stage weights (`IRRIGATION_STAGE_WEIGHTS`, see `lat.md/land-water.md#Irrigation timing`)
  price when water matters most.

## What is broken

- **Water above field capacity is silently discarded.** `gravityDrainage` drains only
  `excess * (1 - retention) * hoursScale` (`soil.ts:542`-`546`), but `waterMm` is then clamped
  to `fieldCapacityMm` (`soil.ts:563`-`566`). The undrained remainder appears in no output:
  not `runoffMm`, not `pondedMm`, not `drainageMm`. With the production `hours: 6`
  (`hoursScale` 0.25) and default retention 0, 75% of excess vanishes per quarter-day tick.
  Nitrate leaching and denitrification read the understated drainage/WFPS, and the ponded
  estimate is understated too (`soil.ts:577`-`589`, `:605`-`610`). See TEX-01.
- Stress onset has no general agent readout: only sorghum publishes a `waterStress` index
  (`src/farmbench/tools/registry/observability.ts:914`). Other crops must infer it from raw
  water values.

## Fix

Reconcile the clamp with drainage:
`const unreported = Math.max(0, soil.waterMm + infiltrated - gravityDrainage - tileDrainage - soil.fieldCapacityMm)`
and add it to `drainage` (or route it to `pondedMm`) before building `waterFlux`, so
`drainageMm` is the true water removed and `waterMm <= fieldCapacityMm` without a hidden loss.
Do not change the saturation/WFPS inputs. Separately, publish the available-water fraction or
`etDeficitFactor` per field for every crop.

Positive regression: a 20 mm infiltration on a field at capacity reports ~20 mm drainage over
the day, a higher leaching flux, and a closing mass balance
`waterIn = drainage + ET + waterDelta + runoff + ponding`.

Negative regression: a dry field below capacity drains zero and keeps its current ET and
water result; tile drainage is unchanged.
