# Stage 5 — Sale gate and price authority

## Question

Are `finishedGoodPriceCentsPerKg` (8,500¢/kg) and `finishedGoodSaleGate` the only price
and gate authority, do `sell_direct` and `sell_product` accept `processed_*` lots and ignore
caller prices, and does every outlet enforce the same gate?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Price authority | `value-added-processing.ts:211` `finishedGoodPriceCentsPerKg` | source-verified | only reader of `PROCESSING_LINES[kind].salePriceCentsPerKg`; `processed_cheese` → 8,500 |
| Gate authority | `value-added-processing.ts:667` `finishedGoodSaleGate` | source-verified | blocks `spoiled`, past expiry (`produced + effectiveShelfLifeDays`), `TRACEABILITY_INCOMPLETE` (`traceabilityComplete`), and `WITHDRAWAL_ACTIVE` (inherited `sourceWithdrawalUntilTick` or live herd withdrawal) |
| `sell_direct` entry | `tools/registry/market-channels.ts:499`, order 78, domain markets, `phase M/A/E` | source-verified | `finishedPrice = finishedGoodPriceCentsPerKg(crop)`; finished goods accepted on direct/contract channels without a crop-id match |
| `sell_direct` gate | `market-channels.ts:915` | source-verified | calls `finishedGoodSaleGate`; blocks `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE`/`TRACEABILITY_INCOMPLETE` before any price or capacity counter |
| `sell_direct` pricing | `directSalePriceCents` + `settledLotPriceCents` (`market-channels.ts:1297`) | source-verified | engine quote = 8,500 × channel premium × standing; `bookValueIsCostBasisOnly` is true because `lotQualityPricingInputs` passes `cropId = processed_*`; caller `price*` keys echoed in `ignoredArgs` |
| `sell_direct` settlement | `sellSpotLot(..., authoritativePriceCents = price)` (`:1378`) | source-verified | posts cash/crop-sales, reduces inventory, records buyer sale and standing |
| `sell_direct` lien | `lienSaleStatusForLot(state, lot.id)` (`:807`) | source-verified | keyed on the **resolved lot id**, so a pledged finished lot cannot be sold |
| `sell_product` entry | `tools/registry/markets.ts:1372`, order 52, domain markets, `phase M/A/E` | source-verified | finished-good branch runs **first**: `finishedGoodPriceCentsPerKg(product)` → `sellFinishedGoodLot` |
| `sell_product` lot choice | `markets.ts:170` `sellFinishedGoodLot` | source-verified | picks first gate-clean lot with enough quantity (`saleableLots.find(...) ?? saleableLots[0] ?? lots[0]`); no lot selector (F-02) |
| `sell_product` gate | `sellFinishedGoodLot` (`:240`) | source-verified | `finishedGoodSaleGate` + `gradedLotSaleGate`; lien check; `lotSettlementGuard`; origin-batch lineage check |
| `sell_product` price | `sellFinishedGoodLot` (`:212`) | source-verified | register price 8,500 (flower goods get the persisted florist grade haircut); caller price keys echoed in `ignoredArgs` |
| Availability without livestock | `tools/registry.ts:1093` `availableToolsForState` | source-verified | `sell_product` is in `LIVESTOCK_ONLY_TOOLS`, but is re-exposed when processed inventory, value-added lines or batches exist |
| Other outlets | `engine/community.ts:428` (food-bank / neighbour gate) | source-verified | applies `finishedGoodSaleGate` to `processed_*` lots before donation/trade |
| `sell_spot` | `markets-tool-sell-spot.ts` | source-verified | crop-sale path; `processed_cheese` is not a crop, so it does not settle a finished lot |
| Caller price keys | `tools/input-schema-fallbacks.ts:941` `REJECTED_PRICE_ARG_KEYS`; `market-channels.ts:963` | source-verified | price/grade keys are accepted by schema validation, echoed as `ignoredArgs`, and never reach settlement |

## Trace

- **Public tools**: `sell_direct` (direct / direct-CSA / food-hub channels), `sell_product`
  (register outlet).
- **Price**: both paths resolve the same register (`finishedGoodPriceCentsPerKg`). `sell_direct`
  applies the catalog channel premium and standing; `sell_product` pays the flat register.
- **Gate**: both call `finishedGoodSaleGate`; the shared settlement guard and lien guard close
  the remaining gaps; the community outlet re-uses the same gate.
- **Ledger/NAV**: `sellSpotLot` posts cash (or receivable) and credits the inventory asset by
  the lot's book value; the register margin is realised at sale. NAV then carries cash only.
- **Observation**: `get_value_added_status` publishes `salePriceCentsPerKg` and
  `expectedRevenueCents` from the same register; the received price is in the sale response.

## Status

- **Outcome: fully functional (source-verified)** for price and gate authority.
- Evidence class: `source-verified` only; runtime unprobed.
- Caveat F-02 (CL-06): `sell_product` cannot choose a lot; with several cheese batches the
  agent cannot sell the oldest/specific batch through that outlet.
- Caveat F-04: when a direct-channel sale spans two cheese lots, the single resolved lot is
  sold and the insufficient-quantity exception is caught as a generic `INVALID_SALE` message
  rather than a typed, recoverable refusal.
- Caveat F-03 (CL-04): the finished price is flat for cheese and does not read the finished
  lot grade, so a downgraded raw milk batch is still priced at 8,500 (or the channel premium).

