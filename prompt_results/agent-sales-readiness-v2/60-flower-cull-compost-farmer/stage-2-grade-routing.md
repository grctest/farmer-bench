# Stage 2 - Grade routing

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#persistedFlowerSaleGrade`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (fields 61-66), `#DEFAULT_GRADE_DISCOUNT` (75), `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (744).

## What works

- The harvest/cut path stamps the flower grade from state-derived quality (flower harvest grade at 88/72/50 thresholds, cull below), and sale paths read the persisted grade (`persistedFlowerSaleGrade`) rather than a caller label.
- `GRADE_DISCOUNTS` contains the florist ladder: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`. `gradeMultiplier` derives from the same table, so an unknown label takes the 5% default rather than a neutral 1.0 - a lot cannot be upgraded by mislabelling.
- A caller `grade` argument on `sell_direct` is put in `ignoredArgs` (`market-channels.ts:924-932`).

## What is broken

`cull` is a shared generic key, so a cull flower lot and a cull grain lot are indistinguishable by grade alone; the flower provenance is only on the lot fields, not the grade string.

## Fix

Namespace flower grades (e.g. `flower:cull`) or carry an explicit `lotClass` in the grade lookup so provenance is part of the key.
