# Stage 05 — Sale gate and price authority — cheese line

**Stage verdict:** Partially functional (source-verified)

`finishedGoodPriceCentsPerKg` (8,500¢/kg) and `finishedGoodSaleGate` are the only price/gate authority at `sell_direct` and `sell_product`; status revenue drift is VF1 and outlet reachability is VF3.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Engine price authority | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` | source-verified | PASS — `processed_cheese` resolves 8,500¢/kg; other ids return undefined. |
| Caller prices ignored | `tools/registry/market-channels.ts:682-698 / tools/registry/markets.ts:665-692` | source-verified | PASS — `FINISHED_GOOD_PRICE_ARGS`/`IGNORED_SALE_PRICE_ARGS` echoed, settlement uses engine price. |
| Spoilage + traceability + withdrawal gates | `engine/value-added-processing.ts#finishedGoodSaleGate:417-451` | source-verified | PASS — `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE`, `WITHDRAWAL_ACTIVE`. |
| Lien by lot id | `engine/market-system.ts:1129 / engine/transaction-friction.ts` | source-verified | PASS — `SALE_REQUIRES_LIEN_RELEASE` keyed on the lot id. |
| Status revenue drift | `tools/registry/value-added-processing.ts:108-116` | source-verified | FAIL — `expectedRevenueCents = register price × quantity` ignores settled channel price (VF1). |
| Outlet reachability | `tools/registry.ts#LIVESTOCK_ONLY_TOOLS:701-732` | source-verified | PASS — raw input requires livestock domain, so both outlets reachable. |

## Complete trace

1. Public tool/action: `sell_direct` (`market-channels.ts`, accepts a `processed_*` lot through a direct/contract channel) and `sell_product` (`markets.ts:660-699`); caller price keys are accepted only to be echoed as `ignoredArgs`.
2. Registration/availability: both provider-visible; `sell_product` is in `LIVESTOCK_ONLY_TOOLS`, so a produce-only farm cannot reach it (VF3).
3. Handler: price from `finishedGoodPriceCentsPerKg(product)`; lot lookup by product/quantity; spoilage, `finishedGoodSaleGate`, graded-lot gate, lien-by-lot-id and standing gates all read persisted state.
4. Engine mutation: `sellFinishedGoodLot` consumes the finished lot, credits cash/crop-sales, debits inventory and posts one ledger entry keyed by the sale.
5. Scheduler/Night: settlement is synchronous at the outlet; `computeNav` sees the lot removed and cash posted once.
6. Observation/alert: rejection codes are specific and non-destructive (`EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `SALE_REQUIRES_LIEN_RELEASE`, `UNKNOWN_PRODUCT`), with `enablingTool` hints; status revenue is an estimate, not the settled price (VF1).

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
