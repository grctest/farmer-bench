# Stage 4 - Grade formation

Check `harvestGrade`; does it consume test weight and protein instead of
ignoring them?

## Trace

`harvestGrade(moisturePct, testWeightLbPerBu, maxMoisture, minTestWeight,
topGradeFloor)` (`src/farmbench/engine/harvest.ts:275-297`):

- moisture above the ceiling -> `high moisture` (`:293`);
- test weight below the minimum -> `light test weight` (`:294`);
- test weight at/above the top-grade floor -> `US No. 1` (`:295`);
- otherwise `US No. 2` (`:296`).

So it **does** consume test weight, and it **does not** consume protein.

Protein still affects the minted grade for barley because the harvest lot grade is
`worstGrade([... maltingGrade ...])` (`crop-completion-harvest.ts:1339-1355`),
where `maltingGrade` comes from `maltingBarleyQuality(proteinPct, ...)`
(`:773-783`). For any other crop, protein never changes grade.

`harvestGradeForCrop` (`crop-quality.ts:2682`) is just `harvestGrade` with the
crop's published bands.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Moisture | ceiling band | harvest.ts:282-293 | source-verified |
| Test weight | min + top floor | harvest.ts:284-296 | source-verified |
| Protein | not an input | harvest.ts:275-297 | source-verified |
| Protein via malting | `worstGrade` includes `maltingGrade` | crop-completion-harvest.ts:1339-1355 | source-verified |
| Crop bands | `harvestGradeForCrop` | crop-quality.ts:2682-2696 | source-verified |

## Assessment

Test weight: yes. Protein: only through the separate malting grade, so the
base grain grade is protein-blind (F16-1).
