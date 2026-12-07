# Stage 1 - Orientation

Can the agent see contract expiries and curve quotes before entering a futures position?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Curve read tool is registered | `get_futures_curve` `src/farmbench/tools/registry/quotes.ts:143-206` | source-verified | Pass |
| Curve covers multiple delivery days | defaults `[30, 60, 90, 120, 180, 270]` `quotes.ts:172-193` | source-verified | Pass |
| Spot is shown beside the curve | `quotes.ts:194-203` | source-verified | Pass |
| Open positions with expiries are shown | `get_futures_positions` `quotes.ts:653-701` | source-verified | Pass |
| Curve's delivery year matches `buy_futures` | `quotes.ts:190-191` vs `src/farmbench/tools/registry/markets.ts:1071-1074` | source-verified | Fail |

## Trace

- Public tool: `get_futures_curve` (`domain: markets`, phase `*`, read-only), `get_futures_positions` (phase `*`, read-only).
- Availability: phase-only filtering (`src/farmbench/tools/registry.ts:747-770`).
- Handler: `futuresQuoteCents(market, crop, deliveryDay, clock.day, clock.yearIndex, clock.yearIndex)`.
- Observation: `marketPositions.futures[]` in `src/farmbench/engine/observe-views.ts:883-952`.
- Ledger: none (read-only).

## What works

The agent can compare near and deferred quotes and see the spot close before trading.

## What is broken

`get_futures_curve` always passes the current year as the delivery year. `buy_futures` bumps a delivery day earlier than today into the next year. For a near-past day the displayed quote and the tradeable contract differ. The output also omits `deliveryYearIndex`.

## How to fix

Compute `quoteExpiryYearIndex` once in `buy_futures` and reuse it in the curve read; echo it in each row.
