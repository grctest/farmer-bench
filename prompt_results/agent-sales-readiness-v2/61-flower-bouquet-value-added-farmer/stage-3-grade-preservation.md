# Stage 3 - Grade preservation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `value-added-processing.ts#processValueAddedBatch` output lot (`:1112-1131`), `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (235), `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `#gradeMultiplier` (744).

## What works

- When the source is a flower lot in bunch units, the output lot inherits `source.grade` (and `storageQuality`); otherwise it gets the line grade (`bouquet`/`wreath`/`dried`). A cull input therefore yields a cull-graded finished lot.
- `sellFinishedGoodLot` detects a flower good (flower lot, flower grade or flower storage quality), resolves `persistedFlowerSaleGrade(lot)` and applies `qualityAdjustedPriceCents(registerPrice, grade)`, so a cull-input bouquet is priced at the 0.35 multiplier while a sound input pays more. `gradeMultiplier` takes the canonical table and never returns a premium for an unknown grade (default 0.95).

## What is broken

No preservation defect: the grade travels from source to output to price.

## Fix

None.
