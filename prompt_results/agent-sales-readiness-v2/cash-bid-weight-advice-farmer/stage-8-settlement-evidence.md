# Stage 8 — Settlement and evidence

Gate: **Partially functional** (the signal layer is economically cosmetic).

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the whole signal layer cosmetic?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets` (bid/weight) + `sell_spot` / `place_limit_order` |
| Handler | `cashBidCents` / `weightClassAdvice` (read-only) |
| Engine mutation | none from the signals |
| Scheduler/Night caller | limit executor only (`market-system.ts:1548`) |
| Persisted state | none from signals |
| Observation/alert | advisory payloads |
| Ledger/NAV settlement | only real sales settle |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice` |
| Evidence | source-verified |

## Trace

The bid is the close ±2% noise (`market-rhythm.ts:163`); `sell_spot` settles at
`counterpartySalePriceCents` (`markets-tool-sell-spot.ts:266-270`), i.e. the
close, **not** the bid. So the bid is never captured: acting on it yields the
close, and there is no bid/ask execution anywhere. Weight advice
(`market-rhythm.ts:167-182`) only selects a label and, at most, points at
`send_to_processing`; it does not alter the processor price or gate. Cash and
buyer standing move only through ordinary sales (e.g. `recordBuyerSale`,
`markets-tool-sell-spot.ts:745-749`), not through the signals.

Conclusion: real sale settlement exists, but the bid/advice signal layer itself
is cosmetic with respect to economics.
