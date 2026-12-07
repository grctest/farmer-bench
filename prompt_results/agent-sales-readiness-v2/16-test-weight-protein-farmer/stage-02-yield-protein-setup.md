# Stage 2 - Yield and protein setup

Trace `yieldPotential` and nitrogen supply into the season's quality outlook.

## Trace

`yieldPotential` (`src/farmbench/engine/yield.ts:17`) =
`catalogMaxYield * soilClassMultiplier * plantingFitness * seedQuality *
populationFactor`. It has no quality or protein input. Live callers:
`crop-zones.ts:496` and `crop-completion.ts:1037`. Quality enters later through
`biologicalYield(potential, dailyQualityProduct)` (`yield.ts:28-33`).

Nitrogen supply reaches protein through the field's `proteinInputs` seam
(`nitrogenRateLbAc`, `nitrogenTiming`, `soilNSupplyLbAc`), consumed at harvest by
`barleyProteinPctFromNitrogen` (`crop-completion-harvest.ts:760-771`) and by
`crop-operations.ts:607`. `crop-nutrients.ts:132` computes
`9.5 + (effectiveN - 60) * 0.022`, where top-dress N counts 1.6x and side-dress
1.2x (`:141-149`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Yield potential | no quality input | yield.ts:17-25 | source-verified |
| Callers | crop-zones; crop-completion | crop-zones.ts:496; crop-completion.ts:1037 | source-verified |
| Quality fold | `biologicalYield` | yield.ts:28-33 | source-verified |
| N -> protein | `barleyProteinPctFromNitrogen` | crop-nutrients.ts:132-150 | source-verified |
| Protein inputs | field `proteinInputs` | crop-completion-harvest.ts:760-771 | source-verified |

## Assessment

The split is intentional: yield is stress-driven, protein is an N-program outcome. No defect in the split itself.
