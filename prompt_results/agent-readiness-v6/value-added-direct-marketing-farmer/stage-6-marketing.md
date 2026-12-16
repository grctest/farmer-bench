# Stage 6 - Marketing

Goal: `sell_direct` and `sell_product` for `processed_*`, contracts/limit orders, specialty delivery with `record_isolation`/`sample_lot`/`settle_specialty_contract`/`file_specialty_document`; standing/capacity, certification, cleanout/refuge/IP, delivery windows, caller-price rejection, `settleDueCollections`.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`, specialty tools in `specialtyMarketToolEntries` | committed-artifact |
| Reachable | pass | needs a finished lot and channel capacity | committed-artifact |
| Executed | pass | `finishedGoodSaleGate` is called from `markets.ts:229`, `market-channels.ts:877`, `markets-specialty.ts:967`, `community.ts:429` and `market-system.ts:1619`; `record_isolation` is registered at `markets-specialty.ts:698` | source-verified (call sites) |
| Effective | pass for the gate; **partial** for specialty pricing | a failed IP lot is downgraded with a `_downgraded` grade suffix that is not a published grade-table entry, so it prices at `DEFAULT_GRADE_DISCOUNT` (5%) rather than the 40 c/bu failed-lot discount (lat.md marketing-channels#Specialty contracts) | committed-artifact |
| Observable / recoverable | pass | contract deadlines on the deadline wall; refusal codes specific | committed-artifact |
| Settled / durable | pass | one posting per outlet; `settleDueCollections` collects receivables | committed-artifact |

## Trace

- Tools: `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract`.
- Owner symbols: `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`; `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#contaminationDowngrade`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`.

## Findings

- **VA-02 (Low)** the downgraded specialty grade falls outside the grade table and prices at the 5% default instead of the intended failed-lot discount.
