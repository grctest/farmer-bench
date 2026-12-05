# 06 · Timing decision — observe a pulse, sell at the engine quote

**Verdict: TECH PASS / ECON PARTIAL** `[source-verified]`

## Decision surface

- Read the close: `get_market_prices` (full market incl. `lastClose`, profiles,
  provenance) and `get_observation` sales slice (per-lot authoritative quote +
  `enablingTool: 'sell_spot'`) — stage 01.
- Sell spot: `sell_spot` (phase `E`) prices from `counterpartySalePriceCents`
  (live close × buyer-standing multiplier, `engine/market-system.ts:1297-1318`),
  then `settledLotPriceCents` with the lot's grade/book/docks
  (`tools/registry/markets-tool-sell-spot.ts:583-635`), applies crop-specific
  drying fee/scale shrink, and settles via `sellSpotLot` (`:673-695`).
- Sell forward into the pulse: `sign_forward_contract` prices off live spot ×1.045
  (`marketing-contracts.ts:527-528,544`); HTA floats to delivery-day spot
  (`:1049-1062`). Futures: engine term-structure quote with seasonal ratio
  (`tools/registry/markets.ts:959-966`).

## Why the econ verdict is only partial (F-01)

`settledLotPriceCents` payable rule (`engine/market-sale-paths.ts:596-622`):
when the lot carries a booked value, payable =
`min(bookedPerUnit, gradeAdjustedMarket)` (state-factor exception ≤1.2× aside).
Harvest lots are booked at `catalogBase × settledValueFactor − dockage`
(`engine/crop-completion-harvest.ts:1349-1353`) — e.g. corn ≈460c×factor.
Consequences for the pulse persona:

- Close rises 460→478 (+4% pulse): spot payout stays ≈460×qty. **Pulse upside = 0.**
- Close falls into harvest discount (460→414): payout falls with the close.
  **Pulse downside is real.** Optimal spot policy collapses to "sell before the
  discount, indifferent above book" — not the documented pulse-timing edge.
- The observation slice still *shows* `netQuoteCentsPerUnit` from the raw close
  (`observe-views.ts:800-805`) beside `spotQuoteCentsPerUnit` (the capped payable,
  :856) — an agent comparing the two sees the truncation only if it reads both.

## Fix pointer

F-01 in `findings-and-fixes.md` (payable = grade-adjusted market price when the
input price is the live close; keep book value as cost-basis reporting only).
