# Stage 5 - Grade truth

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` (2734), `#topGradeFloorForCrop` (2727), `#grainTestWeightBand` (2760), `src/farmbench/engine/harvest.ts#harvestGrade` (273), `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (744).

## What works

- The oilseed lot is graded by the crop's own band: `harvestGradeForCrop` passes the sunflower min test weight and a top-grade floor of `min(58, band.max)` (32 for sunflower), so a 30 lb/bu oilseed is not condemned by a 54 lb grain floor.
- The stored grade prices the sale through the canonical table; no ornamental flower grade is applied to an oilseed lot (the flower ladder only enters through persisted lot grade, and a sunflower lot is not a flower lot).

## What is broken

No defect.

## Fix

None.
