# Stage 2 - Grade truth from lot

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (235), `#isFlowerGrade` (214), `#flowerHarvestGrade`, `src/farmbench/engine/market-channels.ts#directSaleEffectiveGrade` (`:667-668`, `:875`), `src/farmbench/engine/markets.ts#sellSpotLot`.

## What works

- The grade is stamped at harvest from quality and read back from the lot: `persistedFlowerSaleGrade` takes the stamped lot grade if it is a florist grade, else the flower-quality snapshot grade, else floors to `cull` - a missing record can never become a premium.
- Every outlet prices from that persisted value (`directSaleEffectiveGrade`, `effectiveGradeForLot`), and a caller `grade` argument is ignored/echoed.
- A cull lot is refused at non-cull channels.

## What is broken

No defect: fail-closed floor plus state-derived grade.

## Fix

None.
