# Stage 1 — Orientation

The agent needs lot ids, grade and the live buyer bid before any sale. `buildObservation` now exposes a `sales.saleableLots` slice with grade, moisture, a computed quote and `enablingTool:'sell_spot'`, which closes v1's "no saleable-lot view" gap. The remaining problem is that the displayed quote is a simplified formula, not the `settledLotPriceCents` amount that will actually be paid.

## What works

- `buildObservation` (`engine/observe.ts:1179-1249`) attaches `sales` from `buildSalesObservationSlices` (`:1249`; `observe-views.ts:310-377,1971`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `saleableLots` (`:320-376`) reports `lotId`, `cropId`, `quantity`, `grade`, `moisturePct`, `mycotoxinRiskIndex`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit` and `enablingTool:'sell_spot'`.
- `get_market_prices`, `get_market_offers`, `manage_markets action=bid` and `get_market_standing` are live read tools ([[lat.md/events-markets#Markets and prices#Market report rhythm]]).
- `cashBidCents` provides a noisy daily bid (`engine/market-rhythm.ts:131-147`). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- The quoted `netQuoteCentsPerUnit` is `basePriceCentsPerUnit × (1 − gradeDiscountRate) × elevatorMultiplier` (`observe-views.ts:327-335`), whereas the payable price is `settledLotPriceCents(...)` with lot `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, grade, reputation and delivery penalties (`markets-tool-sell-spot.ts:398-431`). The two can differ materially for a graded lot. (F-03)
- No `get_spot_quote(lotId)` read tool runs the authoritative chain; the payable quote is echoed only *after* settlement as `priceCentsPerUnit`/`effectivePriceCentsPerUnit` (`markets-tool-sell-spot.ts:616-617`). (F-03)
- `saleableLots` is capped and keyed by id, so a large inventory can hide the lot the agent wants to sell. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## How to fix

1. Add `get_spot_quote(lotId)` that calls the same `counterpartySalePriceCents` → `settledLotPriceCents` chain as `sell_spot`, returning quote, graded floor, reputation score and premium.
2. Make observation's `netQuoteCentsPerUnit` call that shared function rather than duplicating the formula.
3. Add a `sell_spot` opportunity with the evening-phase prerequisite.

## Evidence

`observe.ts:1179-1249`; `observe-views.ts:310-377`; `markets-tool-sell-spot.ts:398-431,616-617`; `market-rhythm.ts:131-147`. Fixed-seed probe unavailable (EIO); no runtime quote captured.
