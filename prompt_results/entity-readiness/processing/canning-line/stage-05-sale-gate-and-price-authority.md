# Stage 5 — Sale gate and price authority

## Verdict

Partially functional (source-verified). `finishedGoodPriceCentsPerKg('processed_canning')` returns the 1,200¢/kg register price, both `sell_direct` and `sell_product` accept `processed_*` lots, neither reads a caller price, and every inspected outlet calls `finishedGoodSaleGate`. However, downgraded finished lots price inconsistently between the two principal outlets (F-02), and expiration recovery hints differ (F-05).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Price authority | `finishedGoodPriceCentsPerKg` | Static register | n/a | n/a | n/a | Product id `processed_canning` maps to 1,200¢/kg | `get_value_added_status` reports `salePriceCentsPerKg` and expected revenue; quote discovery lists directed finished goods | Sale books cash at the engine quote | `src/farmbench/engine/value-added-processing.ts:210-220`; `src/farmbench/tools/registry/quotes.ts:305-320` | source-verified | Pass |
| `sell_direct` exposure | `sell_direct` (phase `M/A/E`, domain `markets`; channel, crop/product, quantity/qty, optional `lotId`, sale alias keys) | `marketChannelsToolEntries`, order 78; added when live | `sell_direct` handler | `settledLotPriceCents` then `sellSpotLot` | None | Lot selected from state; caller price/grade keys ignored and echoed; direct channel counters persisted by day/year | Sale result includes `lotId`, `priceCentsPerUnit`, revenue, ignored args | Sale posts cash/crop-sales; buyer standing and direct-sales counters update | `src/farmbench/tools/registry/market-channels.ts:499-1510` | source-verified | Pass with F-02/F-05 |
| `sell_product` exposure | `sell_product` (phase `M/A/E`, domain `markets`; `product`/`productId`/`crop`, `quantity`/`qty`) | `marketsToolEntries`, order 52; in `LIVESTOCK_ONLY_TOOLS`, but `availableToolsForState` exposes it when `valueAdded` lines/batches or processed inventory exist | `sell_product` -> `sellFinishedGoodLot` | `sellSpotLot` with register price as authoritative reference | None | Lot chosen by internal filter; caller price keys ignored; no lot selector (F-04) | Returned data has product, lotId, quantity, price, revenue, ignored args | Cash/crop-sales posting via `sellSpotLot`; buyer standing `recordBuyerSale` | `src/farmbench/tools/registry/markets.ts:1372-1435, 170-320`; `registry.ts:1092-1123` | source-verified | Pass with F-02/F-04 |
| Shared gate | `finishedGoodSaleGate` | Called by every finished-good outlet | `finishedGoodSaleGate` | n/a; gate only | Night settlement guard also calls it | Reads batch spoilage/expiry, traceability and inherited withdrawal from state; ignores caller labels | Block codes `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE` | No posting when blocked | `value-added-processing.ts:667-730`; outlets at `market-channels.ts:915`, `markets.ts:255`, `markets-specialty.ts:1006`, `community.ts:432`, `market-system.ts:1793` | source-verified | Pass |
| Lien guard | `lienSaleStatusForLot` on resolved lot | Called by direct and product outlets | sale handlers | n/a | n/a | Blocked lot returns `SALE_REQUIRES_LIEN_RELEASE` | Direct path supplies `enablingTool`; product path relies on code only | No sale | `market-channels.ts:854-862`; `markets.ts:230-245` | source-verified | Pass |
| Grade parity | Compare both outlets on a downgraded lot | n/a | `sellFinishedGoodLot` vs `sell_direct` | `qualityAdjustedPriceCents` applied in direct, not in product | n/a | The same persisted lot can realise 1,080¢/kg or 1,200¢/kg depending on outlet | Both settle from persisted lot state | Different cash proceeds from same lot | `markets.ts:200-230`; `market-channels.ts:1279-1323`; `grade-discounts.ts` | source-verified | **F-02 High** |

## Trace narrative

- **Price register.** `finishedGoodPriceCentsPerKg` requires a `processed_` prefix and a known line suffix. For `processed_canning`, it returns 1,200. Unknown processed names return `undefined` and are not accepted by the finished-good sale path.
- **Caller price immunity.** `sell_direct`, `sell_product` and `process_value_added_batch` never read a caller-supplied price. They echo `price`, `priceCents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents` and `grade`/`gradeId` keys in `ignoredArgs`.
- **Sell direct.** The direct channel gate allows finished goods through any `direct` channel regardless of the channel's `crop_ids`. A food-hub channel still requires its certification; direct channels may carry a published premium and buyer-standing scaling. The base is the register price, so the sale is engine-owned.
- **Sell product.** The processed product routes before the livestock-product path to `sellFinishedGoodLot`. It filters to saleable lots (gate passes), picks a lot that covers the quantity, and settles via `sellSpotLot` with `priceIsStateDerived=true` and `authoritativePriceCentsPerUnit` set to the register price. This blocks any anti-mint clamp from lowering the payable to book value.
- **Gate parity.** `finishedGoodSaleGate` checks batch spoilage, expiry (with structure-adjusted shelf life), traceability and inherited withdrawal. `sell_direct`, `sell_product`, specialty settlement, community donation and the Night settlement guard all call it. A blocked lot posts nothing.
- **Outlet price divergence.** On a lot whose persisted grade is a discount grade (for example `B` produced from a downgraded raw lot), `sell_direct` calls `qualityAdjustedPriceCents` with that grade and discounts the register quote, while `sell_product` applies the register price only. For every non-flower grade, the same lot therefore has two different base prices. This is F-02.

## Findings

- F-02 (High): outlet price parity fails for downgraded finished goods.
- F-04 (Medium): `sell_product` lacks a lot selector.
- F-05 (Medium): expired-lot recovery hints are wrong/missing across outlets.
