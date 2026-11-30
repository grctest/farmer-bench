# Stage 6 — Marketing

**Verdict:** Not fully functional. `sell_product` and `sell_direct` refuse spoiled finished lots, but the specialty outlet relies solely on `finishedGoodSaleGate`, which has no spoilage clause (F10-01/F10-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Finished-good price authority | `value-added-processing.ts#finishedGoodPriceCentsPerKg`; `market-sale-paths.ts#settledLotPriceCents` | source-verified | pass |
| Spoiled guard in spot outlet | `registry/markets.ts:152-155` (`EXPIRED_PRODUCT`) | source-verified | pass |
| Spoiled guard in direct outlet | `registry/market-channels.ts:661-667` (`EXPIRED_PRODUCT`) | source-verified | pass |
| Specialty outlet missing guard | `registry/markets-specialty.ts:994-995` calls only `finishedGoodSaleGate:423` | source-verified | **F10-01** |
| Central gate missing spoil | `finishedGoodSaleGate:423-457` lineage/withdrawal only; `gradedLotSaleGate:334` covers graded lots only; duplicates omitted by `market-system.ts:1185` | source-verified | **F10-02** |
| IP / cleanout / refuge / collections | `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete`, `#refugeComplianceMet`; `marketing-contracts.ts#settleDueCollections`; `direct-channels.ts#directCapacityRemaining` | source-verified | pass |

## Complete trace

- **Exposed:** `sell_product`, `sell_direct` and specialty tools registered once each; caller prices ignored.
- **Reachable:** standing/capacity, certification, cleanout/refuge/IP evidence and delivery windows enforced; `record_isolation` writer live at `:726`.
- **Executed:** each outlet resolves price from state and posts cash/receivable once.
- **Effective:** lineage/withdrawal/spoilage must be enforced at **every** outlet; source shows the specialty path omits the `batch.spoiled` check the other two add, so a spoiled `processed_*` lot can settle there (F10-01). `send_to_processing` is a livestock-carcass receivable path, not a finished-good sale.
- **Observable/recoverable:** post-expiry finance notice only (F10-03); guarded outlets reject non-destructively.
- **Settled/durable / repeatable:** single postings; IP evidence/collections state-derived; parity defect economically exploitable by routing spoiled lots to the specialty channel.
- **Finding links:** F10-01, F10-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
