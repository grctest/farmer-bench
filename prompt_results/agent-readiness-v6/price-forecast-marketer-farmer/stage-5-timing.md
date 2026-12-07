# Stage 5 — Timing

Goal: `manage_markets action=enable`, Night `advanceMarketRhythmNight`,
`stepMarketPrices`, `seasonalMarketFactor`; verify opt-in, once-per-year report steps,
report/crop mapping, shocks, competitor effects and alerts before sale.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_markets action=enable` (`src/farmbench/tools/registry/market-rhythm.ts:66-71`) |
| Reachable | Pass | `createSession` also stamps the seam (`src/farmbench/runner/dispatcher.ts:392`) |
| Executed | Pass (source) | `advanceMarketRhythmNight` called by Night (`src/farmbench/engine/finance-system.ts:199`) |
| Effective | Pass (source) | due report step multiplied into `pricesCents`, floored at 1, then `recordMarketClose` (`market-rhythm.ts:96-113`) |
| Observable | Pass | `MARKET_REPORT` notice per applied report and 7-day alerts (`market-rhythm.ts:126-136,185-207`) |
| Settled/durable | Pass (source) | `appliedReports` keyed `id@yearIndex` prevents a second payment in a year (`market-rhythm.ts:92-93,120-123`) |
| Repeatable | Pass | once per year per report; idempotent across a replay |

## Trace

- **Report set:** `MARKET_REPORTS` — planting intentions day 90 (90 bps), crop progress
  day 190 (120 bps), supply/demand day 250 (180 bps), livestock-on-feed day 210 (140 bps)
  (`market-rhythm.ts:17-32`).
- **Registration/availability:** `marketRhythmToolEntries` order 114.
- **Handler:** `action: 'enable'` returns `enableMarketRhythm(state)`.
- **Engine mutation:** price step on the isolated `markets.report` stream via
  `reportStepBps` (`market-rhythm.ts:60-68`); close recorded through `recordMarketClose`.
- **Scheduler/Night caller:** `finance-system.ts:199`.
- **Persisted state/invariants:** `appliedReports`; prices stay positive.
- **Observation/alert:** notice + `marketRhythmAlerts`.
- **Ledger/NAV:** indirect, via mark-to-market NAV of inventory priced from `pricesCents`.
- **Supply shocks/competitors:** `supplyShockReadContext` is read-only context
  (`market-rhythm.ts:210-246`); supply shocks affect input costs, not the report step.
- **Source symbols:** `MARKET_REPORTS`, `reportStepBps`, `advanceMarketRhythmNight`,
  `enableMarketRhythm`, `marketRhythmAlerts`.
- **Evidence class:** source-verified.

## Notes

The report step is additive to the existing close and keyed per year, so it cannot apply
twice. The `bid` and `weight` reads are advisory only, not settlement authorities
(`lat.md/events-markets.md#Market report rhythm`).

Verdict for this stage: **fully functional (source)**. Runtime: not re-probed.
