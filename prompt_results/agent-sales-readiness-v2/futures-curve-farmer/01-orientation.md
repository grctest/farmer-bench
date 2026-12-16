# Stage 1 — Orientation

**Question:** can the agent see contract expiries and any curve quotes before
entering a futures position?

## What the source shows

- `src/farmbench/tools/registry/quotes.ts#quotesToolEntries` registers
  `get_futures_curve` (read-only, phase `'*'`). It takes `cropId`, optional
  `deliveryDays` (defaults `[30, 60, 90, 120, 180, 270]`, filtered to safe
  integers 1..365), and returns `spotCents` plus `{ crop, deliveryDay,
  quoteCents }` rows from `futuresQuoteCents`, with `enablingTool: 'buy_futures'`.
- Ornamentals are refused through `bushelOnlyCropBlock`.
- `get_market_prices` gives the current close, and `get_upcoming_obligations`
  names futures deadlines with enabling tools.

## Verdict

**Works.** The term structure and spot are visible before entry. No gap.

## Evidence

Source-verified: `tools/registry/quotes.ts#quotesToolEntries`
(`get_futures_curve`).
