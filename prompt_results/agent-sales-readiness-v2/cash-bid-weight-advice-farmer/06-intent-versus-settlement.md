# Stage 6 — Intent versus settlement

**Question:** does `place_limit_order` only record intent with no cash, and is
there a live executor that actually settles?

## What the source shows

- `src/farmbench/tools/registry/markets.ts` `place_limit_order` (order 36,
  `M/A/E`) builds a `scheduled` item of `kind: 'limit_order'` with
  `amountCents` (the limit), optional `productId`, `quantity`, `inventoryLotId`
  and `dueDay`. It returns `status: 'resting'`, `fillSimulated: false`,
  `fillsAt: 'night_close'` and `cashEffectCents: 0`. No cash or inventory moves.
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` is the live
  executor, called from `createMarketSystem`'s Night pass. It finds a saleable
  bushel lot, computes the canonical `spotQuoteForLot` price, fills when
  `quoteCents >= limitCents`, calls `sellSpotLot` (cash), records a
  `LIMIT_ORDER_FILLED` notice and `recordBuyerSale`. Unfilled orders expire on
  their due day with a notice.
- Ornamental orders are rejected at placement and again at the queue head.

## Verdict

**Works.** Intent and settlement are cleanly separated, and the executor is
live. The one caveat is the agent's limit is only a threshold: the fill price is
the quote, which may be materially above the limit.

## Evidence

Source-verified: `registry/markets.ts` (`place_limit_order`),
`engine/market-system.ts#settleLimitOrdersNight`.
