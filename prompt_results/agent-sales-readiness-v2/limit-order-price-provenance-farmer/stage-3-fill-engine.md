# Stage 3 - Fill engine

Is there a live caller that fills a resting limit or stop order against the daily close?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| A Night fill engine exists | `settleLimitOrdersNight` `src/farmbench/engine/market-system.ts:1548-1717` | source-verified | Pass |
| It runs in the Night pipeline | `market-system.ts:443` | source-verified | Pass |
| It prices from the engine quote | `spotQuoteForLot` `market-system.ts:1604-1608` | source-verified | Pass |
| It fills when the quote crosses the limit | `market-system.ts:1628-1635` | source-verified | Pass |
| It settles through the real sale path | `sellSpotLot` `market-system.ts:1659-1671` | source-verified | Pass |
| It rejects gated lots with enabling tools | `limitOrderFillHandling` `market-system.ts:1425-1536` | source-verified | Pass |
| It honours a due year | `dueYearIndex ?? clock.yearIndex` `market-system.ts:1609-1612` | source-verified | Fail for cross-year orders |
| Unnamed orders pick a deterministic lot | `market-system.ts:1591-1600` | source-verified | Risky (first saleable lot) |

## Trace

- Caller: `createMarketSystem` update, Night phase (`market-system.ts:436-445`).
- Selection: named lot, else first saleable lot of `productId`, else the first saleable lot of any crop.
- Gates: bushel-only, lien, buyer standing, specialty identity, finished-good, severe moisture; drying and shrink terms.
- Settlement: `sellSpotLot(..., quoteCents, ..., 'cash')` then `recordBuyerSale`.
- Notice: `LIMIT_ORDER_FILLED` or `LIMIT_ORDER_EXPIRED`.
- Removal: the item is removed on fill or on due day.

## What works

The fill engine is real and reuses the spot lot settlement, so a limit fill posts cash exactly like a spot sale. It is not a notice-only surface.

## What is broken

1. `place_limit_order` never sets `dueYearIndex`, so an order placed on day 350 for day 10 is immediately "due" (10 <= 350) and expires that night instead of resting into next year.
2. With no product or lot named, an order can sell the first saleable lot of an unrelated crop.

## How to fix

Persist `dueYearIndex` at placement; require either `productId` or `inventoryLotId`, or restrict the fallback to the order's declared crop.
