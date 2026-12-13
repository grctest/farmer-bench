# Stage 6 - No double mint

Prompt stage 6: confirm the processed output cannot be sold again as the
original lot and the source cannot be reprocessed.

## What works

- **Value-added output is a different product.** The finished lot is
  `processed_<kind>` with `processedFromLotId` lineage
  (`engine/value-added-processing.ts:942-960`). Feeding it back is refused
  because `rawInputProductId` only maps raw ids (`248-256`) and
  `processed_*` is not in any raw input set, so it fails the alias check
  (`748-757`) with `UNKNOWN_PRODUCT`.
- **The source is gone after full consumption.** `consumeInventoryQuantity`
  filters the lot out (`storage-logistics.ts:906-908`), so the same units
  cannot be processed or sold again. Partial sources remain processable, which
  is correct per-unit consumption, not a double mint.
- **Post-harvest cannot run twice on one lot.** The `alreadyWorked` guard
  rejects any lot carrying a graded/source/processed stamp
  (`postharvest.ts:456-470`); the graded output itself carries
  `sourceLotId`/`gradedAt*`, so a graded lot cannot be re-graded. Graded ids are
  made unique against inventory (`565-575`).
- **Digestate is minted once per digester-year.** `settleBiogasRevenue` uses a
  settlement once key plus the digester's `lastSettledYearIndex`
  (`diversified-enterprises.ts:1227-1255`) and a year-scoped lot id
  (`1320-1328`); `applyDigestate` then consumes that lot with the shared helper
  (`1565-1570`).
- **Energy conversion and settlement are once-keyed.** Conversion refuses a
  replay by ledger once keys (`diversified-enterprises.ts:717-748`); contract
  settlement filters sites by year stamp and once key (`855-950`); power export
  is once-keyed per year/credit sequence
  (`engine/power-system.ts:619-690`).
- **Sale settlement consumes the lot.** `sellSpotLot` calls the shared helper
  (`engine/markets.ts:1052`) before posting proceeds.

## What is broken or missing

- **OF-05 - a blocked graded output can still be sold at another outlet.**
  This is not a double mint (the lot is consumed once), but the expiry and
  withdrawal block is outlet-dependent: specialty outlets call
  `gradedLotSaleGate` (`tools/registry/market-channels.ts:851`,
  `engine/community.ts:437`), while the elevator/contract/filled-order paths
  call only `finishedGoodSaleGate`, which no-ops for non-processed lots
  (`tools/registry/markets.ts:228`,
  `engine/value-added-processing.ts:512-513`). The lot is consumed once, but it
  is consumed when it should have been refused.
- **OF-04 - graded lots drop the source herd id**, so the withdrawal check
  falls back to all herds (`gradedLotSaleGate`, `engine/value-added-processing.ts:442-470`);
  that is over-blocking, not double minting.
- **Batch records are pruned on sale.** `activeProcessingBatches`
  (`engine/value-added-processing.ts:629-641`) keeps only batches whose output
  lot still exists, so the per-batch provenance disappears once the output is
  sold. The output lot's own `processedFromLotId` and the chain audit remain;
  this is bounded-record design, not a mint.

## Fix

- OF-05: apply `gradedLotSaleGate` in `sellSpotLot` or at each outlet wrapper.
- OF-04: copy `sourceHerdId`/origin onto graded lots.
- No change to the mint-once paths; they are the strongest part of this slice.
