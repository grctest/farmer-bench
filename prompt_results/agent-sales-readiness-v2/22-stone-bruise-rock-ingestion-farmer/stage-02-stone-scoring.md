# Stage 2 - Stone scoring

Trace `stoneBruiseDockagePct`; is a stony field's dockage computed and stored on the lot?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Dockage function | bounded share 0..0.12 from stone load | `src/farmbench/engine/soil-grading.ts:335-340` | source-verified |
| Crop sensitivity | 0.6x fruit, 0.7x oilseed, etc. | `src/farmbench/engine/soil-grading.ts:324-333` | source-verified |
| Harvest computation | `stoneDockage = stoneBruiseDockagePct(stoneLoad) * sensitivity` | `src/farmbench/engine/crop-completion-harvest.ts:692-697` | source-verified |
| Soil quality factor | `stoneQualityFactor` calls the same dock | `src/farmbench/engine/soil-grading.ts:258-263`, `:555` | source-verified |
| Stored on lot | not as a field; folded into `harvestedQuantity` | `src/farmbench/engine/crop-completion-harvest.ts:1312-1322` | source-verified |

## Trace

The dock is computed from persisted field stone load and crop-specific sensitivity, and it is
also part of the soil grading quality factor. It is applied as a quantity haircut at lot
creation rather than written as a `stoneDockagePct` field on the lot.

## Verdict

Partially functional: dockage is computed and priced, but not stored/observable on the lot
(F22-3).
