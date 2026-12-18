# Stage 3 — Fill engine (`settleLimitOrdersNight`)

Question: does `settleLimitOrdersNight` fill a resting limit order against the
daily close with real cash?

Design references: [[events-markets#Markets and prices]],
[[events-markets#Market report rhythm]] (resting orders key notices by order
id), [[finance#Ledger]].

## Live-caller chain

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` → `markets` system
(`src/farmbench/engine/systems.ts#createStandardSystems`) →
`src/farmbench/engine/market-system.ts#createMarketSystem` → Night branch
(lines 549–556) → `settleLimitOrdersNight` (line 556, defined at 1681). This
is the only production caller; the tool `place_limit_order` only writes the
scheduled item.

## What works

- The fill is evaluated at the Night close, after the evening market step
  (`stepMarketPrices` is evening-only and idempotent via `lastClose`,
  `src/farmbench/engine/markets.ts`, lines 568–642), so there is no intraday
  path and no price drift between quote and settlement within the pass.
- The executed price is the engine quote, not the caller's limit:
  `quoteCents = spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator).priceCentsPerUnit`
  (`market-system.ts`, lines 1734–1738), and `sellSpotLot` is called with
  `priceIsStateDerived = true` (lines 1785–1800). The limit is only the
  crossing threshold. This matches
  [[events-markets#Markets and prices]]: "All paths are derived from persisted
  market state and catalog profiles rather than caller input".
- Settlement is real: `sellSpotLot` (`src/farmbench/engine/markets.ts`,
  lines 932–1138) consumes inventory, posts `cash` debit / `crop_sales`
  credit (and a `storage` debit for drying fees) through
  `postLedgerEntry`, and the fill then calls
  `recordBuyerSale(next, 'elevator', sold.revenueCents)` (line 1811), so
  buyer standing moves too.
- Gated lots are refused with a specific code and enabling tool before any
  cash moves: ornamental, grade hold/quarantine/unsound, graded-lot expiry or
  withdrawal, byproduct, lien, blacklisted buyer, specialty identity,
  finished-good and severe moisture (`limitOrderFillHandling`,
  `market-system.ts`, lines 1495–1673). Notices are keyed by order id
  (`NOTICE-LIMIT-REJECTED/FILLED/EXPIRED-<id>`) and bounded by
  `src/farmbench/engine/market-rhythm.ts#appendBoundedMarketNotices`.

## Probe evidence (fixed seed 1, direct Night pass)

P2:

```
placed: OK id= SCHED-1 | cash unchanged: true | resting: 1
fill notice: Limit order SCHED-1 filled 100 corn at the authoritative spot quote 400c (limit 1c)
cash delta: 40000
lot remaining: 900
resting after: 0
```

The fill posted exactly `100 bu × 400c` and removed the order. Note the quote
is 400c, not the 460c market base: `settledLotPriceCents` takes the lower of
the lot's booked value (400,000c/1,000 bu) and the market-grade quote
(`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, cited in
[[enterprise-economics#Chains and sale paths]]).

## What is broken or missing for an AI agent

1. **Partial fills discard the remainder (Medium, F08).** `fillQuantity` is
   `min(unreserved lot quantity, item.quantity ?? lot.quantity)`
   (`market-system.ts`, lines 1743–1753), but a successful fill always deletes
   the whole order (lines 1824–1829). A 500 bu order against 200 bu available
   sells 200 bu and silently drops the other 300 bu of intent.
2. **First-lot fallback (Medium, F07).** When the order names no product and no
   lot, `lot = saleable[0]` (line 1730) — the first bushel lot in inventory
   order, not necessarily the one the agent meant.
3. **Order ids can collide (High, F01).** Two live orders sharing an id make
   the Night invariants throw; they also make the `NOTICE-…-<id>` keys
   collide, so `appendBoundedMarketNotices` keeps only the first notice
   (dedupe by id, `market-rhythm.ts`, lines 108–130).
4. **The observation can mislead the crossing decision (Medium, F04).** See
   stage 1; the engine quote an agent sees before the close is not the quote
   the fill uses.
5. **Notice cap can drop lifecycle evidence (Low, F16).**
   `MARKET_NOTICE_DAILY_LIMIT` is 24 (`market-rhythm.ts`, line 89); past that,
   fill/reject/expiry notices for the day are silently dropped.
6. **No stop orders** (Medium, F09): the only order kind is `limit_order`
   (`market-system.ts`, line 1686; `observe-views.ts`, line 1469).

## How to fix

- In `settleLimitOrdersNight`, on a fill compute
  `remaining = (item.quantity ?? fillQuantity) - fillQuantity`; when
  `remaining > 0`, rewrite the order with the reduced quantity instead of
  deleting it.
- Require `productId` or `inventoryLotId` at placement (stage 2), removing the
  `saleable[0]` branch.
- Harden id allocation (stage 2, F01).
- If stops are intended, add a `stop_order` kind settled from the same close
  with an explicit trigger direction.
