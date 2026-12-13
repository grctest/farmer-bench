# Stage 7 - Settlement

If an order fills, does it post real cash or a receivable rather than only a
notice?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Fill | `sellSpotLot(..., 'cash', false, true)` | `src/farmbench/engine/market-system.ts:1789-1804` |
| Cash | revenue posted to cash by the sale path | `src/farmbench/engine/markets.ts:940-1000` |
| Standing | `recordBuyerSale(next, 'elevator', sold.revenueCents)` | `src/farmbench/engine/market-system.ts:1815` |
| Notice | `LIMIT_ORDER_FILLED` with quantity and quote | `src/farmbench/engine/market-system.ts:1805-1814` |
| Inventory | lot reduced by the sale | `src/farmbench/engine/markets.ts:940-1000` |
| Handling | drying fee and paid quantity from the shared lot handling | `src/farmbench/engine/market-system.ts:1758-1761` |

## Trace

A fill is a complete spot sale: cash increases, the lot is reduced, elevator
standing is recorded, and a notice reports the fill. The notice is in addition
to settlement, never instead of it. If no lot matches or a gate blocks, no cash moves and the order is rejected or left to expire.

## What works

- Real cash settlement through the canonical lot sale path.
- Standing moves with the sale.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
