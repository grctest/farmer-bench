# Stage 3 — Fill engine

**Question:** does `settleLimitOrdersNight` fill a resting limit order against the
daily close with real cash?

## What the source shows

`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` is called from
`createMarketSystem`'s Night pass (after futures margin enforcement). For each
resting `limit_order`:

- rejects ornamental crops at the queue head with a `NOTICE-LIMIT-REJECTED` notice,
- finds a saleable bushel lot (by id, product, or first),
- computes `closeCents = marketPrice(market, crop)` and
  `quoteCents = spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator).priceCentsPerUnit`,
- fills when `quoteCents >= limitCents`, quantity is available and handling gates pass,
- calls `sellSpotLot(... quoteCents ... priceIsStateDerived: true)`, which posts
  cash and removes inventory,
- appends a `LIMIT_ORDER_FILLED` notice and `recordBuyerSale`,
- rejects on block with a specific enabling tool, or expires the order on its due day.

## Verdict

**Works.** The fill engine is live, uses the canonical quote and settles cash.
No gap.

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`.
