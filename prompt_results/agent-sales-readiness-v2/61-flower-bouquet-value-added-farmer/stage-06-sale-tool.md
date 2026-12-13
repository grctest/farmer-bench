# Stage 6 - Sale tool: is the finished-good sale exposed and gated on the live path?

## Probe

Command (not run in this source-only batch): seed 1, hold a finished bouquet lot in a hold/quarantine state, then `sell_product { product: 'processed_bouquet', quantity }` and diff cash. Seed 1. No observed result is claimed.

## Source inspected

- `sellFinishedGoodLot` (`tools/registry/markets.ts:156-260`) is a private helper; the public route is `sell_product` (`:895-950`), which dispatches to it whenever `finishedGoodPriceCentsPerKg(product)` resolves. `sell_direct` is the second outlet (`market-channels.ts:514`, `:876-890`).
- `finishedGoodSaleGate` is enforced in both (`markets.ts:222`; `market-channels.ts:876-890`).
- Batch lineage: the sale requires a matching `originBatch` and `processedFromLotId` (`markets.ts:210-220`), so an unbacked `processed_*` lot is refused.
- Shared hold/unsound gate: `sellFinishedGoodLot` does **not** call `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock`; on the finished path `sell_direct` skips `lotConsumptionBlock` (`market-channels.ts:890-912` condition `finishedPrice === undefined`). `finishedGoodSaleGate` checks spoilage, expiry, traceability and withdrawal, not hold, quarantine or unsound grade (`value-added-processing.ts:533-570`).

## Assessment

Exposed and reachable, but a hold/unsound bypass exists (F1, medium): a finished lot that is held, quarantined or carries an unsound grade can still be sold because the shared gate is skipped for finished goods. Fix: call `lotConsumptionBlock(lot, clock)` (or at least `lotGradeHoldQuarantineBlock`) before `finishedGoodSaleGate` in `sellFinishedGoodLot` and in the `sell_direct` finished branch, returning the block code plus its enabling tool.

Runtime: not re-probed.
