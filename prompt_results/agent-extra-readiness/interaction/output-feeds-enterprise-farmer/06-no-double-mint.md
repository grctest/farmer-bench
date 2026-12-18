# Stage 6 — No-double-mint: can the processed output be sold again as the source, or the source be reprocessed?

**Contract (docs).** `lat.md/crop-operations.md#Value-added processing` and
`#Specialty post-harvest and protected cultivation`: an already graded or
processed lot is refused, so a second pass cannot reset a dated shelf life or
compound a premium; caller-supplied grade/price keys are ignored; a pledged lot
needs a lien release; provenance is consumed with the sold quantity.

**What works (source-verified).**

- Reprocessing a graded input is refused:
  `processHarvestLot` rejects any lot carrying `gradedAtYearIndex`/
  `gradedShelfLifeDays`/`sourceLotId`/`processedFromLotId` with `ALREADY_GRADED`
  (`src/farmbench/engine/postharvest.ts:522-535`).
- Processing an expired graded input is refused before mutation:
  `processValueAddedBatch` calls `gradedLotSettlementBlock` and returns
  `EXPIRED_PRODUCT` (`src/farmbench/engine/value-added-processing.ts:900-908`).
- The processed output has a distinct product id (`processed_*`) and distinct
  lot id (`VAL-LOT-*`), so `sell_spot`/crop channels cannot read it as the source
  crop; `sell_product`'s finished-good path checks that an `originBatch` exists
  and that `processedFromLotId` matches the batch's `sourceLotId`, returning
  `UNKNOWN_LOT` otherwise (`src/farmbench/tools/registry/markets.ts:216-230`).
- A processed lot cannot be re-sold after full consumption because the lot row
  is removed (`consumeInventoryQuantity`, storage-logistics.ts:891-893);
  `settle_specialty_contract` refuses a repeat via `settledLotIds`
  (markets-specialty.ts:1032-1038).
- Lien release is required before cash: `lienSaleGuard` is checked in
  `sellFinishedGoodLot` (markets.ts:208-211), the specialty outlet (947-961),
  and Night fills (`market-system.ts:1561-1571`).
- Batch capacity and id high-water mark are bounded/retained
  (`MAX_PROCESSING_BATCHES`, `batchSequence`: 291, 1055-1059).

**What is broken / missing for an agent.**

- **M2 (withdrawal laundering).** `processValueAddedBatch` refuses only the
  `EXPIRED_PRODUCT` code from `gradedLotSettlementBlock`
  (value-added-processing.ts:903-908); a `WITHDRAWAL_ACTIVE` graded lot passes
  into a canning/freezing line (input aliases include produce/potato/etc.,
  lines 93-105, 116-126). Because graded lots carry no herd stamp (postharvest.ts
  168-174, 643-661), the new batch inherits no withdrawal
  (`sourceWithdrawalUntilTick` at 604-621 returns `undefined` for a crop product
  with empty ids), so a blocked source can be re-minted as a clean `processed_*`
  lot. This is a real no-double-mint/withdrawal gap even though value accounting
  itself is not duplicated.
- **H1 (sale-gate bypass).** An expired or withdrawn `*-GRADED` lot can settle
  through `settle_specialty_contract`, which applies only `finishedGoodSaleGate`
  to `processed_*` products and never the graded gate
  (`markets-specialty.ts:928-980`). This is the "blocked graded output settles
  at an outlet that checks only the finished-good gate" seam from the prompt.
- **M1 (grading provenance).** The value-added sale gate's live withdrawal
  probe is disabled for fully consumed sources (644-653 with
  `matchingResidueHerds` returning `[]` at food-safety.ts:79-82), so a new
  treatment on the true source herd after processing is not reflected in the
  finished good's sale eligibility.

**Fix.** Refuse any non-null graded settlement block in `processValueAddedBatch`
(M2); stamp source herd identity on graded lots and use `lotSourceHerdIds` in
`gradedLotSaleGate` (M2); persist batch `sourceHerdIds` for `finishedGoodSaleGate`
(M1); add `gradedLotSettlementBlock` to `settle_specialty_contract` (H1). See
[findings-and-fixes.md](findings-and-fixes.md).

**Findings referenced:** H1 (High), M1, M2 (Medium). Pure id/value double-mint
refusals pass.
