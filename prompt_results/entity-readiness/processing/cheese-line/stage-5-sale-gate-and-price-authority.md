# Stage 5: Sale gate and price authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | `sell_direct` (`market-channels`), `sell_product` (`markets`); `sell_product` unlocked by processed inventory/line/batch | `market-channels.ts:476-...`; `markets.ts:911-...`; `registry.ts:1058-1061,1077` |
| Reachable | A positive-qty `processed_cheese` lot in inventory; no certification prereq for the base cheese sale | same |
| Executed | Both outlets derive price from `finishedGoodPriceCentsPerKg`; caller price keys echoed ignored | `market-channels.ts:515,1152,924-931`; `markets.ts:169,942-947` |
| Effective | Single gate `finishedGoodSaleGate` at direct, product, specialty, pickup/community and market-system outlets | `market-channels.ts:877`, `markets.ts:185,239`, `markets-specialty.ts:963`, `market-system.ts:1612`, `community.ts:429` |
| Observable | Result data echoes engine price, lot id, ignored args, block codes with enabling tools | `markets.ts:283-286`; `market-channels.ts:878-892` |
| Settled | `sellSpotLot` posts inventory→cash at the state-derived quote; buyer standing recorded | `markets.ts:251-267,268-287` |
| Repeatable | Lien guard keys the resolved lot id; spoiled/withdrawn lots blocked every time | `market-channels.ts:766,818,1010`; `finishedGoodSaleGate:625-666` |

## Complete trace

- **Public tool / action & schema:** `sell_direct` (action `sell_direct`, channel id + `product`/`crop` + `quantity` + optional `lotId`/`lot_id`; caller price/grade keys in `ignoredInputArgs` at `market-channels.ts:924-931`). `sell_product` (action `sell_product`, domain `markets`, phase `M/A/E`, keys `product`/`productId`/`crop`/`product_id`, `quantity`/`qty`; `FINISHED_GOOD_PRICE_ARGS` + `IGNORED_SALE_PRICE_ARGS` + `grade` echoed in `ignoredArgs` at `markets.ts:942-947`). `sell_product` is admitted when `finishedGoodPriceCentsPerKg(product) !== undefined` (`:927`).
- **Registration & availability:** both registered once via `marketChannelsToolEntries`/`marketsToolEntries`; `availableToolsForState` hides `sell_product` behind `LIVESTOCK_ONLY_TOOLS` but re-admits it when processed inventory/lines/batches exist (`registry.ts:1041-1051,1058-1061,1077`).
- **Handler:** `sell_direct` resolves the named lot (`NO_SUCH_LOT`/`UNIT_MISMATCH` on bad id/unit, `:592-665`) or falls back to `eligibleLots[0]` (`:683`); `sell_product` calls `sellFinishedGoodLot` (`:933-938`).
- **Engine mutation:** `finishedGoodPriceCentsPerKg('processed_cheese') = 8,500` from `PROCESSING_LINES.cheese.salePriceCentsPerKg` (`value-added-processing.ts:206-214`, `:68`). `sellFinishedGoodLot` filters saleable lots through `finishedGoodSaleGate` and `gradedLotSaleGate` (`:180-191`), checks buyer standing/contract review, lien (`lienSaleGuard`, `:208-211`), lineage (`:216-238`), then the sale gate again (`:239-250`), and calls `sellSpotLot(..., priceIsStateDerived = true, authoritativePriceCentsPerUnit = priceCentsPerKg)` (`:251-267`). `sell_direct` uses `finishedPrice` as `rawBasePrice` (`:1152`) and applies the same gate (`:876-894`) and lien (`:766/818/1010`).
- **Scheduler / Night caller:** `market-system#settleDueProcessing` and other pickup paths call `finishedGoodSaleGate` (`market-system.ts:1612`), so Night settlements enforce the same block.
- **Persisted state & invariants:** inventory lot `productId = processed_cheese`, `unit = kg`, `processedFromLotId`; batch lineage at `extendedSystems.valueAdded.batches[]`; invariants cover unique ids and non-negative values (`state/invariants.ts`).
- **Observation / alert:** price and expected revenue published by `get_value_added_status` (`registry/value-added-processing.ts:242-267`); block codes include `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `SALE_REQUIRES_LIEN_RELEASE` with enabling tools.
- **Ledger / NAV settlement:** `sellSpotLot` enforces reserved quantities, graded-lot settlement blocks and a single authoritative quote (`engine/markets.ts:932-...`); `recordBuyerSale` updates counterparty standing (`markets.ts:268-273`); cash recomputed from ledger (`:274-287`).
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`, `#finishedGoodSaleGate`; `src/farmbench/tools/registry/markets.ts#sell_product`, `#sellFinishedGoodLot`; `src/farmbench/tools/registry/market-channels.ts#sell_direct`.

## Notes

- The gate checks `batch.spoiled` and the absolute expiry ordinal (`:631-640`), then traceability, inherited withdrawal and live herd withdrawal (`:641-665`), so no caller argument can clear a block.
- `sell_direct` keys its lien guard on the resolved lot id (`lot.id`/`settlementLot.id`), not the product id (CF4 resolved).
- **F-04 (Medium, `sell_product` lot selector)** is the only remaining gap in this stage; it does not affect price or gate authority. The sale outlet itself is therefore graded Pass.
- Cheese price is grade-blind: `settledLotPriceCents` is not passed a grade for non-flower finished goods (`market-channels.ts:1197-1213`), so the static grade of F-02 has no economic effect here.
