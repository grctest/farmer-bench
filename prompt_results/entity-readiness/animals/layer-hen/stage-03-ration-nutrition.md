# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Ration card | `SPECIES_RATIONS.layer = { required: ['layer-ration'], substitutes: ['cattle-grain'] }` (`src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`) | source-verified |
| Scoring | `evaluateRation` returns `complete: true, outputMultiplier: 1` for layer-ration; substitute-only (`cattle-grain`) returns `substituteOnly: true, outputMultiplier: 0.7`; nothing returns `0.45` (`livestock-ration.ts#evaluateRation`) | source-verified |
| Live consumers | `evaluateRation` called from `src/farmbench/engine/livestock-husbandry.ts` (feed action), `src/farmbench/tools/livestock/registry-livestock.ts` (feed handler) and `src/farmbench/engine/livestock-nutrition.ts` | source-verified |
| Switch penalty | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (0.6 health/day for 7 days after a ration change), called by `src/farmbench/engine/livestock-husbandry.ts` | source-verified |
| Seasonal feed index | `src/farmbench/engine/livestock-ration.ts#layerFeedIndex` (winter peak 1.06, summer trough 0.94), called by `src/farmbench/engine/grazing.ts` and `registry-livestock.ts` | source-verified |
| Water need | catalog 0.25 L/head/day; `sizeWater` uses 20 head per drinker space for poultry (`livestock-ration.ts#sizeWater`) | source-verified |
| Intake -> production | `heatIntakeFactor` feeds feed-need and health in the tick; `productUnitsPerHead` (`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`) applies `layerCycle.multiplier` and `layingHead/head` | source-verified (see stage 4 finding on heat -> lay) |

## Trace

`manage_livestock action=feed` -> `registry-livestock.ts` feed handler -> `evaluateRation('layer', fedComponents)` -> ration completeness and multiplier persisted on the herd feed seam -> Night `advanceHerdForTick` consumes ration quality for feed need/health -> egg accrual via `productUnitsPerHead`.

## Findings

None new. A grain-only layer flock stays alive at 0.7 output rather than dying, matching the documented "substitute-only" contract; a switch mid-lay pays the 7-day acidosis-style penalty.
