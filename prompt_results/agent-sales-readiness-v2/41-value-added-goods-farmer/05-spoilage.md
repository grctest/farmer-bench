# Stage 5 - Spoilage

Does `EXPIRED_PRODUCT` reject an out-of-date lot before any cash is posted?

## What works

- `finishedGoodSaleGate` (`src/farmbench/engine/value-added-processing.ts:533-575`)
  returns `EXPIRED_PRODUCT` when the batch is marked spoiled or when
  `now >= producedDay + shelfLifeDays` (`:542-548`), before traceability and
  withdrawal checks.
- `gradedLotSaleGate` (`:444-461`) applies the same spoilage stamp to graded
  post-harvest lots.
- Both finished-good outlets call the gate before settlement:
  `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:234-240`) and
  `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:873-891`).
- The nightly `advanceProcessingNight` (`value-added-processing.ts:1033-1110`)
  marks expired batches spoiled, posts a cash-neutral inventory/loss write-down
  at `SHELF_LIFE_SPOILAGE_SHARE`, and emits an Inbox notice.
- `dispose_expired_finished_good` is a real once-keyed paid disposal
  (`value-added-processing.ts:1145-1215`; tool at
  `src/farmbench/tools/registry/value-added-processing.ts:299`).

## What is broken or missing

- **The sale refusal names no recovery tool.** `sellFinishedGoodLot` maps the
  block to `EXPIRED_PRODUCT` and `sell_product` returns only
  `{product, quantity}` (`markets.ts:235-240`, `935`). The agent is not told
  about `dispose_expired_finished_good`.
- **An expired first lot blocks fresh lots.** Because the helper picks the
  first matching lot (`markets.ts:186-191`), a fresh second lot of the same
  product cannot be sold until the expired one is disposed.
- **Expiry-by-date but disposal needs the spoiled stamp.**
  `disposeExpiredFinishedGood` refuses unless `batch.spoiled === true`
  (`value-added-processing.ts:1157`), while the sale gate blocks by date even
  when `spoiled` is false (`:542-548`). Between expiry and the next Night, the
  lot is both unsellable and undisposable.
- **No per-lot shelf-life expiry in observation**, only spoiled counts
  (`src/farmbench/engine/observe-alerts.ts:2188-2200`).

## How to fix

1. Return `enablingTool: 'dispose_expired_finished_good'` and the lot id on
   `EXPIRED_PRODUCT`.
2. Select the first non-expired lot, or accept `lotId`.
3. Let disposal proceed when the batch is past its dated expiry even if the
   nightly stamp has not run (compute expiry in the precondition).
4. Add soonest-expiry data to observation.
