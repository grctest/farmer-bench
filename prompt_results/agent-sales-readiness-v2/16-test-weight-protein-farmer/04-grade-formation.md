# 04 — Grade formation

## What the persona needs

At harvest the lot's grade must be the worst of its real measurements — moisture, test weight, protein/germination malting spec, disease/sprout — and that grade must be persisted on the lot used for the sale.

## Docs intent

- [[crops.md#Crops and soil#Yield and harvest#Harvest grading and settlement]]: `harvestGrade` checks moisture first, test weight second, against a 15.5% / 54 lb-per-bushel floor and a 58 lb top-grade floor; `harvestToInventory` is the single lot-mint choke point.
- [[crops.md#Crop quality and rotation memory]]: malting barley quality reads the 9–12.5% protein band; `advanceStoredCropQuality` regrades grain lots in place.

## Source trace

- `harvestGrade(moisturePct, testWeightLbPerBu, maxMoisture, minTestWeight, topGradeFloor)` ([harvest.ts:280](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:280)) — moisture → `high moisture`; then `< min` → `light test weight`; then `>= topGradeFloor` → `US No. 1`, else `US No. 2`. It consumes **test weight and moisture**; protein is not an argument.
- `harvestGradeForCrop` ([crop-quality.ts:2918](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2918)) supplies the crop moisture ceiling, the crop's published minimum test weight and the top-grade floor, then calls `harvestGrade`.
- Whole-field harvest builds the final grade with `worstGrade([...maltingGrade, ...harvestGradeForCrop(...)])` ([crop-completion-harvest.ts:1533](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1533)).
- `worstGrade` ([grade-discounts.ts:128](/workspace/farmer-bench/src/farmbench/engine/grade-discounts.ts:128)) picks the candidate with the highest `GRADE_DISCOUNTS` rate, i.e. the lowest quality; ties keep the earliest candidate (so a malting lot stays `malting` because it is offered before `US No. 1`, both 0).
- `maltingGrade` comes from `maltingBarleyHarvestSettlement` → `maltingBarleyQuality` which uses protein, moisture, germination (and DON/fusarium).
- Zoned harvest uses the same `worstGrade([quality.grade, diseaseGrade, sproutGrade, birdGrade, shatterGrade, maltingGrade])` ([crop-zone-commit.ts:791](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:791)) and the same `harvestGrade` in `crop-zones.ts:1455`.
- `harvestToInventory` ([harvest.ts:600](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:600)) stores `grade`, `testWeight`, `moisturePct`, `valueCents`.

## Fixed-seed runtime evidence (`--seed 1`)

`probe-quality-chain.ts`:

- `harvestGrade(14, 52)` → `light test weight`; `(14, 56)` → `US No. 2`; `(14, 60)` → `US No. 1`; `(18, 60)` → `high moisture`.
- `worstGrade` ordering: `malting` (0) and `US No. 1` (0) tie, so a malting lot with US No. 1 test weight stays `malting`; any `US No. 2` (0.02) or worse in the candidate list overrides `malting`.
- `maltingBarleyQuality` output for in-band protein (10.38) with germination 96: `{accepted:true, grade:'malting', valueFactor:1.08}`; out-of-band (12.58): `{accepted:false, grade:'feed', valueFactor:0.785}`.

## What works

- The grade is the worst candidate across moisture, test weight, disease, sprout and malting, and the lot stores that grade plus its test weight and moisture.
- The malting grade is correctly overridden by a worse test-weight or moisture grade through `worstGrade`.
- `harvestGrade` does consume test weight (the prompt's suspicion that it ignores it is false for test weight).

## What is broken or missing for an agent

1. **`harvestGrade` does not consume protein (by design) (not a defect; documentation clarity).** Protein enters only through the separate `maltingGrade` candidate. If an agent reads `harvestGrade` alone, it will not see protein. Fix docs only: say "protein enters via `maltingBarleyHarvestSettlement` → `worstGrade`".
2. **The `light test weight` branch is unreachable for all grain (Medium).** Because `grainTestWeightBand` never returns a value below `minTestWeightLbPerBu`, the `testWeightLbPerBu < minTestWeight` branch of `harvestGrade` cannot fire from harvest state. See [02-yield-and-protein-setup.md](02-yield-and-protein-setup.md).
3. **Stored grain regrading can move malting→feed but not the reverse (documented, OK).** `advanceStoredCropQuality` regrades malting/feed lots at night on germination decay; this is live in `crop-quality.ts` and consistent.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **working** — grade formation is the worst-of candidate list and consumes the realized test weight; the light-test-weight sub-band is unreachable.
