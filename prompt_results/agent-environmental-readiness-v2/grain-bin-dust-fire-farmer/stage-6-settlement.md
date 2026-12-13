# Stage 6 - Settlement: are smoke grades and spoilage reflected in bushels and revenue?

## What works (source-verified)

- The dust-fire loss mutates the physical lot (quantity down, value down) and posts the matching
  `losses`/`inventory` ledger entry, so book value and per-bushel value stay consistent
  (`src/farmbench/engine/bin-entry.ts#recordBinEntry`).
- The smoke-damaged grade flows into the sale path: `effectiveGradeForLot` caps suspect lots at
  `sample` and outlet pricing reads the persisted grade
  (`src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts`).
- Drying/aeration settlement reprices the lot on moisture and grade retention
  (`src/farmbench/engine/drying.ts` aeration settlement, `gradeValueRetention`).
- Storage pests have a priced cure and contaminated lots are flagged (`baitStoragePests`,
  `storagePestExposure`), so bin prep has real outlets.

## What is broken or missing

- The smoke-damaged grade is set unconditionally by the entry loss, overwriting a better grade even
  when the fire was small; there is no partial grade ladder for dust exposure.
- No revenue evidence ties the smoke grade to an outlet discount in source (the discount is
  applied by the market path, but no published band is attached to `smoke_damaged` here).
- Spoilage in stored lots is settled through several paths (drying, crop quality, storage
  logistics) with no single published reconciliation.

## How to fix

1. Grade by exposure severity rather than a single `smoke_damaged` stamp.
2. Publish the `smoke_damaged` discount band and let the sale path quote it back to the agent.
3. Reconcile spoilage in one Night report (rate, bushels, value) per lot.
