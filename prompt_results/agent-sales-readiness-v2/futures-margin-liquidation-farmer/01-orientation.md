# Stage 1 — Orientation

**Question:** can the agent see futures tools, margin balances and cash before
opening a position?

## What the source shows

- `src/farmbench/tools/registry/markets.ts` registers `buy_futures` (order 63),
  `close_position` (64) and `deposit_futures_margin` (65), phase `M/A/E`.
- `src/farmbench/tools/registry/quotes.ts#quotesToolEntries` registers
  `get_futures_curve`, which reads the same `futuresMarkPriceCents` quote the
  Night marks and `close_position` settle.
- `get_market_prices` returns the market state including `positions`, and
  `get_nav_breakdown` (`tools/registry/observability.ts`) plus the finance
  readouts expose cash and the margin asset. `get_upcoming_obligations` names
  futures deadlines with enabling tools (`lat.md/finance.md`).

## Verdict

**Works.** Positions, curve, margin and cash are observable before entry.
No gap.

## Evidence

Source-verified: `tools/registry/markets.ts`, `tools/registry/quotes.ts#quotesToolEntries`.
