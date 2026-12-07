# Stage 3 - Premium constants

Are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` consumed by a payment?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Constants | `src/farmbench/engine/market-sale-paths.ts:713-714` (150 and 40) | source-verified |
| Consumers | `src/farmbench/tools/registry/markets-specialty.ts:1520-1524` | source-verified |
| Contract price | `contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU` (`:1524`) | source-verified |
| Feed price | `feedPrice = max(1, price - MALTING_FEED_DISCOUNT_CENTS_PER_BU)` (`:1520-1523`) | source-verified |
| Posting | `maltingBarleySettlementCents` -> `postSpecialtySettlement` (`:1537-1577`) | source-verified |
| Duplicate authority | programme table also carries 150 (`specialty-contracts.ts:745`, F40-03) | source-verified |

## Trace

Both constants feed the actual settlement inputs. The spread between outcomes is 190c/bu (`price + 150` versus `price - 40`) before any caller-clamped discount. Neither constant is caller-settable; `maltingPriceCentsPerBu` and `feedPriceCentsPerBu` are pushed into `ignoredArgs` (`:1506-1519`).

## Result

Functional. Both constants move real cash.
