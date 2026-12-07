# Stage 8 — Settlement and evidence

Gate: **Partially functional** (the named suspect seam is real).

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets` + `sell_spot` |
| Handler | `advanceMarketRhythmNight` (`market-rhythm.ts:83-138`) |
| Engine mutation | `pricesCents` only, plus a recorded close |
| Scheduler/Night caller | `finance-system.ts:199` |
| Persisted state | `appliedReports`; **`basePricesCents` unchanged** |
| Observation/alert | `MARKET_REPORT` notice |
| Ledger/NAV settlement | only via a subsequent sale |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` |
| Evidence | source-verified (arithmetic) |

## Trace

`advanceMarketRhythmNight` writes the bumped prices into `market.pricesCents`
(`market-rhythm.ts:103-113`). But `stepMarketPrices` computes the next close
from `state.basePricesCents ?? state.pricesCents` (`markets.ts:534`) and then
overwrites both `pricesCents` and `basePricesCents` (`markets.ts:566-571`). Since
the rhythm step never touches `basePricesCents`, the very next evening close
discards the report step.

Window in which the step is still observable: the Night it is applied plus the
following morning/afternoon (before the next evening). A sale in that window
settles at the bumped quote; otherwise the step is gone. That makes the
announcement effect transient and non-compounding, not a durable path shift.
See `findings-and-fixes.md#F02-1`.
