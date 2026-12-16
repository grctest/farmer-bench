# Stage 3 - Specialty post-harvest

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/postharvest.ts#processHarvestLot` is reached from
  `src/farmbench/tools/registry/crop-animal-expansion.ts` (call at 114).
- It refuses a zero-quantity raw lot, converts capacity into native lot units
  without rounding intake upward, trims loss, upgrades grade within daily
  capacity, mints a collision-checked `*-GRADED` output id with a dated life,
  and refuses an already graded/processed lot so a second pass cannot compound
  the premium (`lat.md/crop-operations.md#Specialty post-harvest and protected
  cultivation`).
- `postharvestProduceGrade` caps the processed grade by persisted storage loss,
  bruise and chilling.
- Expiry is enforced at Night (`advancePostharvestNight`) and disposal is a
  posted, once-keyed cost (`disposeExpiredGradedLot`,
  `dispose_expired_finished_good`).

## What is broken or missing

- The graded-lot sale gate is not enforced at every outlet: `sell_product`
  (`src/farmbench/tools/registry/markets.ts`, markets.ts:229) calls only
  `finishedGoodSaleGate`, which returns null for a non-`processed_` product
  (`value-added-processing.ts#finishedGoodSaleGate`, value-added-processing.ts:625-630).
  `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` (481-512)
  is called by market-channels.ts:854 and community.ts:415, but not by
  markets.ts. A graded lot past its dated shelf life can therefore settle
  through `sell_product`.
- The `*-GRADED` lot carries `sourceHerdId` only if the source did; after source
  consumption there is no herd to scope the withdrawal probe (stage 6).

## Fix

- Call `gradedLotSettlementBlock` (value-added-processing.ts:527-539) from the
  `sell_product` path before `sellSpotLot`, exactly as market-channels does,
  and persist source herd ids on the graded lot.
