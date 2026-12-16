# Stage 4 - Yield path

Verdict: **Fully functional** (advisory vs real production is separated).

Goal: compare `record_block_yield` with `harvest_perennial_block`; bounded history, duplicate-year rejection, juvenile gate, quality factors, and no economic value from a caller yield without production.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Yield history | `recordBlockYield` (`src/farmbench/engine/perennial-blocks.ts:647`) - validates a finite `yieldScore` in [0,1] with `PRECONDITION_FAILED` (F17-02 fixed), bounded annual entries | source-verified |
| Harvest | `harvestBlock` (`perennial-blocks.ts`) - rejects establishment day, requires bearing age and season, mints a fruit lot with grade/value | source-verified |
| Juvenile gate | `perennialBlockFactor` returns a juvenile factor below bearing age; harvest checks bearing | source-verified |
| Duplicate year | record rejects a duplicate year for the same block | source-verified |
| Advisory vs real | `recordBlockYield` writes history only (no lot, no cash); `harvestBlock` is the only settlement producer (single settlement consumer per `lat.md/crops.md#Orchard and perennial husbandry`) | source-verified |
| Quality | `perennialQualityFactorForField` / block crop load / biennial / frost injury | source-verified |

## Gate results

All applicable gates pass: a caller yield cannot create cash or inventory, and harvest is state-gated.

No findings at this stage.
