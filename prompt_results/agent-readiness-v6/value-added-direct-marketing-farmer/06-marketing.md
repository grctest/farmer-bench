# Stage 6 - Marketing

Can finished `processed_*` lots be sold through every advertised outlet under the same
gates, with caller prices rejected and cleanout/refuge/IP requirements enforced?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - direct | `sell_direct` registered once (`market-channels.ts#marketChannelsToolEntries:465`) | source-verified | pass |
| Exposed - product | `sell_product` registered once (`markets.ts#marketsToolEntries`); available without livestock when value-added inventory exists (`LIVESTOCK_ONLY_TOOLS` exception in `src/farmbench/tools/registry.ts`) | source-verified | pass |
| Exposed - contracts | `sign_marketing_contract`, `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract` each registered once | source-verified | pass |
| Reachable - direct | channel exists and is direct/contract; crop or finished price accepted; certification gate; standing/contract-review block; direct daily capacity (`directCapacityRemaining`, `market-channels.ts:945`); quantity positive | source-verified | pass |
| Reachable - product | processed lot must have an origin batch and matching lineage (`UNKNOWN_LOT`), pass lien and `finishedGoodSaleGate`, and have positive quantity (`markets.ts:208-260`) | source-verified | pass |
| Reachable - specialty | `lotId` required (`UNKNOWN_LOT`), lot saleable, crop-share/lien gates, slot reservation needs buyer + deliverySlot | source-verified | pass |
| Executed - direct | lot/unit/grade matching, cull-channel rule, packing labour, ledger posting | source-verified | pass |
| Executed - product | engine register price for the finished good (`finishedGoodPriceCentsPerKg`), `sellSpotLot` at that price, buyer-sale record and cash true-up | source-verified | pass |
| Executed - specialty | `identityPreservedSettlementCents` prices the lot from persisted identity data (`markets-specialty.ts:1384`); `cleanoutComplete` and `refugeComplianceMet` gate settlement (`specialty-contracts.ts:1238,1253`) | source-verified | pass |
| Caller price | direct/product/specialty reject or echo caller price marks; the register/catalog price is engine-owned | source-verified | pass |
| Collections | `settleDueCollections` is called by the marketing contract Night path (`marketing-contracts.ts:1021`) | source-verified | pass |
| Forward contracts | `signForwardContract` has a live tool caller (`markets.ts:582`); `FORWARD_PREMIUM_BPS` is engine-owned | source-verified | pass |
| Observable / recoverable | block codes and `enablingTool` hints; `get_market_standing` | source-verified | pass |
| Settled / durable | lots decrement once; cash/receivable postings balanced; contract records persist | source-verified | pass |

## Trace

- Public tools: `sell_direct`, `sell_product`, `sign_marketing_contract`,
  `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`,
  `record_isolation`, `sample_lot`, `settle_specialty_contract`.
- Handler: `sell_direct` (`market-channels.ts`), `sell_product` (`markets.ts`),
  specialty registry (`markets-specialty.ts`).
- Engine: `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`,
  `settledLotPriceCents` (`market-sale-paths.ts`), `identityPreservedSettlementCents`,
  `cleanoutComplete`, `refugeComplianceMet`, `settleDueCollections`,
  `signForwardContract`, `directCapacityRemaining`.
- Persisted state: inventory lots, contracts, receivables/scheduled collections,
  ledger.
- Ledger/NAV: cash/receivables debit, inventory credit, sales difference.

## Notes

- `send_to_processing` (livestock carcass receivable) is a different path from
  finished-good sales and is not counted as an outlet here.
- Specialty settlement consumes a real lot; uncapped caller quantities cannot mint
  cash.
