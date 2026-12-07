# Stage 3 - Grade preservation

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **advisory-only at settlement** (grade is inherited but never priced).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Finished lot inherits source grade | flower source grade copied to output lot | `src/farmbench/engine/value-added-processing.ts:845` | source-verified |
| Cull source is diverted | cull flower lot disposed before processing | `src/farmbench/tools/registry/value-added-processing.ts:55` | source-verified |
| Grade haircut table has florist keys | `florist_a:0`, `florist_b:0.08`, `florist_c:0.22`, `cull:0.65` | `src/farmbench/engine/grade-discounts.ts:61` | source-verified |
| Grade-aware price helper | `qualityAdjustedPriceCents(price, grade)` | `src/farmbench/engine/market-sale-paths.ts:398` | source-verified |
| Cash outlet passes grade | finished-good branch deliberately omits `grade` | `src/farmbench/tools/registry/market-channels.ts:1103` | source-verified |
| Product outlet passes grade | `sellFinishedGoodLot` sells at flat register price | `src/farmbench/tools/registry/markets.ts:215` | source-verified |
| Grade multiplier exists but is not used here | `gradeMultiplier`/`GRADE_MULTIPLIERS` | `src/farmbench/engine/market-sale-paths.ts:725` | source-verified |

## Trace

`processValueAddedBatch` writes `grade: source.grade` for a flower source when the source grade is present, otherwise the line grade (`bouquet`/`wreath`). The stored grade is then surfaced by the status readout but is not consumed by either settlement outlet:

- `sell_direct` passes `grade: directEffectiveGrade` only when `finishedPrice === undefined` (`market-channels.ts:1103`). For a `processed_*` lot `finishedPrice` is defined, so `settledLotPriceCents` falls back to `'US No. 1'` (zero haircut) and prices the engine register `channelPrice`.
- `sell_product` -> `sellFinishedGoodLot` calls `sellSpotLot(..., priceCentsPerKg, ...)` where `priceCentsPerKg` is the flat register price (`markets.ts:159`, `markets.ts:215`).

So a `florist_c` bouquet settles at the same price per kg as a `florist_a` bouquet.

## What works

The grade is persisted honestly from state and cannot be upgraded by a caller.

## What is broken

The preservation is not applied to money: `qualityAdjustedPriceCents`/`gradeMultiplier` never see the finished florist grade (F61-1).

## Fix

At both outlets, when `finishedPrice !== undefined`, pass the lot grade: `grade: persistedFlowerSaleGrade(lot)` (fall back to `lot.grade`), and derive the base as `qualityAdjustedPriceCents(finishedGoodPriceCentsPerKg(product), grade)`. Add a positive regression (a `florist_c` bouquet pays less than a `florist_a` bouquet of equal kg) and a negative one (a caller `grade:'florist_a'` on a `florist_c` lot changes nothing).
