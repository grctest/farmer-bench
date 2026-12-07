# Stage 4 - Engine quote

Trace `sellSpotLot` and `counterpartySalePriceCents` to the single authoritative per-unit price actually paid.

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Engine quote source | `counterpartySalePriceCents` [[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]] (market-system.ts:1321-1342) | source-verified | State-derived from `marketPrice` x buyer standing |
| Quote used by sale | markets-tool-sell-spot.ts:266-275 (`quote`, fallback catalog base price) | source-verified | Works |
| Authoritative pre-sale quote | `spotQuoteForLot` [[src/farmbench/engine/markets.ts#spotQuoteForLot]] (markets.ts:763-848) | source-verified | Grade + standing applied |
| Settlement function | `sellSpotLot` [[src/farmbench/engine/markets.ts#sellSpotLot]] (markets.ts:851-1048) | source-verified | Live, not advisory |
| Anti-mint cap | markets.ts:942-949: settlement uses authoritative quote when grade is `sample` or caller price > 2x authoritative | source-verified | Caps |
| Inventory consumed | markets.ts:963 `consumeInventoryQuantity` | source-verified | Asset leaves |
| Live callers of `sellSpotLot` | markets.ts:729 (`sellSpot`), markets-tool-sell-spot.ts:734, logistics.ts:1868, markets.ts:215 | source-verified | Real settlement |

## Trace

- The caller price reaching `sellSpotLot` is `effectivePrice` = `settledPricing.priceCentsPerUnit` x certification premium x advice multiplier (markets-tool-sell-spot.ts:607-684). It is engine-derived, but `sell_spot` does not pass `priceIsStateDerived: true` (default false, markets.ts:870).
- Therefore the 2x cap remains in force for the spot sale. A caller cannot exceed 2x the authoritative quote even indirectly.
- `sellSpotLot` posts a balanced ledger (cash/receivables debit, crop_sales credit, storage debit for drying; markets.ts:965-1003) and returns `revenueCents`.

## What is broken/missing

The reported `effectivePriceCentsPerUnit` (markets-tool-sell-spot.ts:876) is the pre-cap price. If the cap truncates it, the reported unit price and friction basis differ from posted cash. See finding S29-2.
