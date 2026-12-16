# Stage 6 - No-double-mint

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- A processed or graded lot is refused for a second processing pass, so the
  output cannot be re-graded for a compounded premium
  (`lat.md/crop-operations.md#Value-added processing`,
  `#Specialty post-harvest and protected cultivation`; source refusals in
  `processValueAddedBatch`/`processHarvestLot`).
- `sell_product` refuses a `processed_` lot with no origin batch or a mismatched
  `processedFromLotId` (`UNKNOWN_LOT`, markets.ts:206-228), so a forged
  processed id cannot sell.
- Finished goods are priced from the register, ignoring caller prices
  (`lat.md/tool-catalog.md#Markets and logistics`).
- `processedLotProvenance` and `headAlreadyRemovedFromLot` stop a finished good
  from removing the same live head twice
  (`src/farmbench/engine/livestock-value.ts`).

## What is broken or missing

- The source lot is fully removed on processing, so a later sale of "the
  original lot" fails by id (correct), but the output's lineage to the source
  herd is lost if the batch did not persist it (stage 2), and the graded-lot
  gate is skipped at `sell_product` (stage 3) - a double-settlement risk for
  shelf-life, not for quantity.
- Disposal of an expired output releases the batch record but keeps the batch-id
  high-water mark (`lat.md/crop-operations.md#Value-added processing`), which is
  correct for ids but means "no residue" depends on the disposal path being
  called.

## Fix

- Persist source herd ids and apply the graded/processed gate uniformly at every
  outlet; add an invariant that every inventory lot with `processedFromLotId`
  names an existing batch.
