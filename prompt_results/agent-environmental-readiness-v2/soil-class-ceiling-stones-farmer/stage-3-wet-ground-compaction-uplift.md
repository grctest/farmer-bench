# Stage 3 — Wet-ground compaction uplift

Working wet soil must raise compaction and drag yield.

## What works
`compactionUplift` (`src/farmbench/engine/soil-grading.ts:93`) raises compaction from saturation/WFPS, and the work-order path passes real implement weight and tyre pressure (`crop-completion.ts:1026-1046`). `soilGradingQualityFactor` applies `compactionYieldFactor` (`soil-grading.ts:447-458`), and `lat.md/crops.md#Soil` plus `lat.md/land-water#Drainage` document wet-ground trafficability.

## What is broken or missing for an agent
At harvest, `soilGradingQualityFactor` calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace` (`soil-grading.ts:440-446`); `SoilGradingQualityInput` has no weight/pressure fields, so the harvest-time uplift ignores the implement that actually caused the damage.

## Fix
Extend `SoilGradingQualityInput` with weight/pressure from the harvest work order, or align the WFPS threshold with the trafficability band and label the term as a proxy (`findings-and-fixes.md#F2`).

## Evidence
[S] source-verified. No source modified.

## Renewal (current source)

Stage remains partial: work-order settlement passes real weight/pressure (`crop-completion.ts:1026-1046`) and `compactionYieldFactor` is live (`soil-grading.ts:447-458`), but `soilGradingQualityFactor:437-446` still calls `compactionUplift` with only saturation/WFPS at harvest (F1).
