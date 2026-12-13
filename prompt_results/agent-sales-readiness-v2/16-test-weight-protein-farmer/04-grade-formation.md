# Stage 4 - Grade formation: does `harvestGrade` consume test weight and protein?

## What the loop needs

The grade the lot carries into settlement should be a function of the measured test weight and protein (plus moisture), so the quality bands are priced through one grade authority.

## Source trace

`src/farmbench/engine/harvest.ts#harvestGrade(moisturePct, testWeightLbPerBu, maxMoisturePct, minTestWeight, topGradeFloorLbPerBu)` (lines 275-297):

- `moisture > max` -> `high moisture`
- `testWeight < min` -> `light test weight`
- `testWeight >= topGradeFloor` -> `US No. 1`
- otherwise `US No. 2`

It has **no protein parameter**. Test weight is consumed (three bands); protein is not.

Protein reaches the lot's grade separately: `src/farmbench/engine/crop-completion-harvest.ts:774-789` calls `maltingBarleyQuality` for barley and folds `maltingGrade` into `worstGrade([...])` at lines 1336-1352. `lat.md/crops.md` ("Yield and harvest") states "Harvest grade and moisture come from `harvest.ts#harvestGrade`", which is only true for the moisture/test-weight part.

## What works

- Test weight really forms the grade: a light lot is downgraded, and a heavy lot reaches US No. 1 (floor capped by the crop's catalog max via `topGradeFloorForCrop`).
- The realized test weight is persisted on the lot and observable (`readGrainLotQuality`, `observe-views.ts:924`).

## What is broken or missing

- **Protein bypasses the documented grade authority (F-16-01).** It is a barley-only bolt-on; for every other crop, protein is stored and displayed but never graded or priced. A wheat lot with 8% or 16% protein carries the same grade.
- `harvestGrade` has no protein input at all, so a future crop protein band cannot be expressed in the one helper the docs name.

## Fix

Either extend `harvestGrade` with an optional per-crop protein band (and feed the malting band through it), or rename the docs to "moisture and test-weight grade" and document the separate malting fold. Add protein-band rows to the crop catalog if wheat protein is meant to price.
