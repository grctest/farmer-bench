# Stage 8 — Settlement and evidence

> Does a fixed-seed 365-day year show the value actually landing in cash,
> receivables, NAV or buyer standing, or is the whole signal layer cosmetic?

**Answer: the settlement primitives land real value; the bid/advice signal
layer itself lands none, and no committed artifact demonstrates the loop.** Of
the four staged mechanisms, two have real cash/standing effects (`settleLimitOrdersNight`,
`send_to_processing` → `settleDueProcessing`) and two are advisory or display-only
(`cashBidCents`, `weightClassAdvice`; the livestock-on-feed report moves quotes
nothing prices from). The one committed `limit_order_fill` reference scenario
places an order and stops.

## What the design docs claim

- `lat.md/events-markets.md#Markets and risks`: limit fills are Night work in
  `createMarketSystem`, and reports are an opt-in repricing.
- `lat.md/scoring.md#NAV and outcomes`: inventory NAV is a book mark; a sale is
  the cash path.
- `lat.md/finance.md#Ledger`: every money movement is a balanced posting.

## What the code actually does

### Where each mechanism lands

| Mechanism | Live caller | Effect |
|---|---|---|
| `cashBidCents` | `manage_markets action=bid` only | none — returns the input state |
| `weightClassAdvice` | `manage_markets action=weight` only | none — returns the input state |
| `advanceMarketRhythmNight` | `engine/finance-system.ts:187` (Night finance pass) | mutates `market.pricesCents`/`basePricesCents`, appends a close-history row and a notice |
| `settleLimitOrdersNight` | `engine/market-system.ts:556` (Night markets pass) | sells inventory, posts cash, updates buyer standing |
| `send_to_processing` | `tools/registry/markets.ts:1418` | posts a receivable; `settleDueProcessing` (`market-system.ts:1124-1173`) pays cash on pickup day |

Inventory NAV reads `lot.valueCents` (`engine/scoring.ts#collectRawSums`,
lines 766–779), not the market price, so a report-day repricing does not revalue
stored lots. It does cap sale proceeds: `settledLotPriceCents`
(`engine/market-sale-paths.ts`, lines 681–708) pays
`min(lot value, grade-adjusted market)`. A favorable report therefore cannot lift
a low-basis stored lot above book; an unfavorable one binds.

### The spot-friction seam

`sell_spot` calls `spotSaleFrictionCents`
(`tools/registry/markets-tool-sell-spot.ts`, lines 791–798) with
`bidUnitCents: effectivePrice` (the settled quote) and
`askUnitCents: unitPrice` (the raw market quote). `spotSaleFrictionCents`
(`engine/transaction-friction.ts`, lines 307–332) charges
`bidAskSpreadCents(bid, ask)` = `max(0, ask - bid)` times quantity, plus
`SPOT_SALE_FEE_BPS` 20 and `SPOT_SALE_SLIPPAGE_BPS` 5. The two inputs are not
two sides of one market: one is what the sale already pays, the other is the
market reference. The settlement price has already applied the difference, so
the spread is charged a second time.

The Night limit executor (`market-system.ts`, lines 1784–1800) calls
`sellSpotLot` directly and never charges this tool-layer friction, so the same
lot sold by limit fill nets strictly more than by `sell_spot`.

## Fixed-seed probes (`--seed 1`)

Same 1,000 bu corn lot (book 400 c/bu, market 460 c/bu), 10 bu:

```
sell_spot:        gross 4000, friction 610, net 3390   (spread 600 + fee 8 + slippage 2)
limit fill:       cashDelta 4000
```

Report day 210 on the seed-1 catalog opening:

```
cattle 150000 -> 148755
hog     45000 -> 44627
corn      460 ->    460
notice "Scheduled livestock_on_feed moved prices -83 bps"
```

Processing hand-off (seed 1, beef cow-calf herd):

```
send_to_processing {herdId, headCount:1} -> OK scheduledId PROC-0-1-1, pickupDay 15
```

## Committed evidence

`docs/reference/scripted-year-baseline.json` (lines 76–92) records the sales
mechanic scenario `limit_order_fill` with seed `1`:

```
"scenario": "limit_order_fill",
"targetValueFlowCents": 0,
"toolCodes": [ { "tool": "place_limit_order", "code": "OK" } ]
```

Its spec (`runner/scripted.ts`, lines 735–743) only calls `place_limit_order`
with `{ priceCents: 50_000, expiresDay: 30 }` and never advances to Night; it is
explicitly excluded from the core scenarios (lines 62–65). There is no committed
market-rhythm, cash-bid or weight-advice scenario, and no committed limit-fill
cash delta.

## What works

- The Night limit executor posts a balanced ledger entry, consumes the lot,
  writes a notice and updates buyer standing (`recordBuyerSale`).
- Processor delivery posts a receivable that `settleDueProcessing` later turns
  into cash, and the delivery result names the scheduled id and pickup day.
- Report steps mutate persisted prices and are replay-idempotent
  (`appliedReports` keyed `<report>@<year>`).

## What is broken or missing for an AI agent

1. **The signals themselves settle nothing** (`F-EVID-1`, medium). Both central
   helpers are advisory-only, so a bid/advice-driven year depends entirely on
   the agent manually choosing another tool.
2. **Limit fills bypass spot friction** (`F-FRICTION-1`, high). Seed 1: 4000
   vs 3390 net on the same lot, an 18% advantage for parking a 1-cent limit
   order.
3. **The friction spread double-charges the settlement-vs-market gap**
   (`F-FRICTION-2`, high). `bidAskSpreadCents` is fed the settled price and the
   market price, not a bid and an ask.
4. **No committed evidence of a fill** (`F-EVID-2`, medium). The scenario named
   `limit_order_fill` has zero value flow and is non-core.
5. **The report rewrites the day's realized close** (`F-REPORT-1`, low).
   `advanceMarketRhythmNight` calls `recordMarketClose` at Night
   (`engine/market-rhythm.ts`, lines 234–237) after the evening close already
   recorded the same day; `recordMarketClose` (`engine/markets.ts`, lines
   81–97) replaces the same-day row with post-report prices, and
   `realizedMarketPriceCents` (`engine/marketing-plan.ts`, lines 106–124) uses
   that history for forecast calibration.
6. **The livestock-on-feed report is cosmetic** (`F-REPORT-2`, medium). It
   moves `cattle`/`hog` quotes (`engine/markets.ts#DEFAULT_PRICE_PROFILES`,
   lines 422–433) that no livestock sale prices from; `send_to_processing`
   uses catalog product prices and `cullQuoteForHerd` uses herd state, and
   `weightClassAdvice` reads no price at all.

## Fix

- Apply the same friction authority to every sale path (or to none) so the
  Night executor and `sell_spot` cannot disagree; if friction is wanted, pass a
  true bid and ask from one market, not the settled price and the market
  reference.
- Add a core sales-mechanic scenario that actually reaches Night and records the
  cash/standing delta, and a paired bid/advice lens (sell on the signal vs sell
  on the prior close) to the reference artifact.
- Record the evening close separately from any Night report adjustment (for
  example a `reportSteps` field), so forecast verification reads the real close.
- Route livestock-on-feed information into a price something reads (a live
  weight/cull quote), or stop moving cattle/hog quotes and mark the report as
  informational.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Bid/advice have no settlement caller | `grep cashBidCents|weightClassAdvice`; `market-rhythm.ts` 268–309 | source-verified |
| Limit fill posts cash/standing | `market-system.ts` 1784–1811; `buyer-standing.ts` 243 | source-verified |
| Processing receivable settles | `market-system.ts` 1124–1173; `markets.ts` 1871–1913 | source-verified |
| Inventory NAV is book value | `scoring.ts` 766–779; `market-sale-paths.ts` 681–708 | source-verified |
| Spot friction math | `markets-tool-sell-spot.ts` 791–798; `transaction-friction.ts` 12–16, 307–332 | source-verified |
| Probe numbers | seed 1 dispatcher/helper calls above | runtime-probed |
| `limit_order_fill` only places | `docs/reference/scripted-year-baseline.json` 76–92; `runner/scripted.ts` 62–65, 735–743 | committed-artifact |
| Close history rewritten | `market-rhythm.ts` 234–237; `markets.ts` 81–97; `marketing-plan.ts` 106–124 | source-verified |
