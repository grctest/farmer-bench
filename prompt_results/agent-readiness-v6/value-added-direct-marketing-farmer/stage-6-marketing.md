# Stage 6 — Marketing

**Verdict:** Not fully functional. `sell_product` and `sell_direct` refuse spoiled finished lots, but the specialty outlet relies solely on `finishedGoodSaleGate`, which has no spoilage clause (F10-01/F10-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Finished-good price authority | `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195`; `market-sale-paths.ts#settledLotPriceCents:205` | source-verified | pass |
| Spoiled guard in spot outlet | `src/farmbench/tools/registry/markets.ts:145-148` (`EXPIRED_PRODUCT`) | source-verified | pass |
| Spoiled guard in direct outlet | `src/farmbench/tools/registry/market-channels.ts:661-668` (`EXPIRED_PRODUCT`) | source-verified | pass |
| Specialty outlet missing guard | `src/farmbench/tools/registry/markets-specialty.ts:995` calls only `finishedGoodSaleGate:417` (no spoil clause) | source-verified | **F10-01** |
| Central gate missing spoil | `finishedGoodSaleGate:417-451` checks lineage/withdrawal only; duplicates exist in two handlers, omitted in `market-system.ts:1180` | source-verified | **F10-02** |
| IP / cleanout / refuge / collections | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents:323`, `#cleanoutComplete:247`, `#refugeComplianceMet:378`; `marketing-contracts.ts#settleDueCollections:310`, `#signForwardContract:398`; `direct-channels.ts#directCapacityRemaining:115` | source-verified | pass |

## Complete trace

- **Exposed:** `sell_product` (`markets.ts:654`), `sell_direct` (`market-channels.ts:335`) and specialty tools (`markets-specialty.ts:400,839`) registered once each; caller prices ignored.
- **Reachable:** standing/capacity, certification, cleanout/refuge/IP evidence and delivery windows are enforced; `record_isolation` has a live writer (:726).
- **Executed:** each outlet resolves price from state and posts cash/receivable once.
- **Effective:** lineage/withdrawal/spoilage should be enforced at **every** outlet; source shows the specialty path omits the `batch.spoiled` check that the other two add, so a spoiled `processed_*` lot can settle there (F10-01). `send_to_processing` is a livestock-carcass receivable path, not a finished-good sale.
- **Observable/recoverable:** post-expiry finance notice only (F10-03); rejected sales are non-destructive at the guarded outlets.
- **Settled/durable:** single postings; IP evidence and collections derive from state.
- **Repeatable/economical:** repeat sales work; the parity defect is economically exploitable by routing spoiled lots to the specialty channel.
- **Finding links:** F10-01, F10-02.
