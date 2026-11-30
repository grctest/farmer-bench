# Stage 3 — Rain-driven erosion and nutrient runoff

Rain must actually remove soil and P/K with real state mutation.

## What works
`erosionLossKgHaPerYear` (`soil.ts:1118`) and `phosphorusPotassiumRunoffKgHa` (`soil.ts:1251`) are called by settlement (`agronomy.ts:983-990`, `agronomy-field-weather.ts:301-317`), the nutrient loss is applied through `applyNutrientFlux`, and `applyErosionSoilDebit` is now live (`agronomy.ts:1005-1018`) — the former dead-code finding is fixed. Waterway sediment is charged for tiled fields (`agronomy.ts:991-1001`).

## What is broken or missing for an agent
Settlement calls `waterwaySedimentLossKgHa` directly, not `waterwaySedimentLossForField` (`tile-drainage.ts:633`), which applies conveyance share; maintained waterways change the reported number (`observability.ts:2252`) but not the settled loss. The `get_erosion_status` tool also reports the proxy runoff from Stage 1 rather than the settled value.

## Fix
Call the field-aware sediment seam in `agronomy.ts` and the shared runoff seam in the tool (`findings-and-fixes.md#F1,F2`).

## Evidence
[S] source-verified, [R] runtime-probed (tool/observation mismatch). `lat.md/land-water#Drainage` documents the intended seam.

## Renewal (current source)

Stage is fully functional: settlement calls `waterwaySedimentLossForField` (`agronomy.ts:1069`) so maintained waterways reduce settled sediment, and `runoffForField` gives the tool the same number as settlement. Both former settlement/observation gaps are resolved.
