# Stage 7 — Settlement

**Question:** if an order fills, does it post real cash or a receivable rather
than only a notice?

## What the source shows

- A fill calls `sellSpotLot` with the settlement account `'cash'`. That helper
  consumes inventory and posts a balanced ledger entry debiting `cash` and
  crediting `crop_sales` (plus any drying/inventory legs) and returns
  `revenueCents`.
- The market system then appends a `LIMIT_ORDER_FILLED` notice and calls
  `recordBuyerSale(next, 'elevator', sold.revenueCents)`, moving buyer standing.
- Rejections and expiries post nothing, only a notice.

## Verdict

**Works.** A fill is a real cash settlement and a standing move, not a notice.

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`.
