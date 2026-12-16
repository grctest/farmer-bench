# Stage 5 - Timing (opt-in report days, Night steps)

Verdict: **Fully functional** (mechanics). Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_markets action=enable` in `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`, phase `M/A/E`. |
| Reachable | pass | Opt-in: `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` creates `extendedSystems.marketRhythm`; without it the Night pass is a no-op. |
| Executed | pass | `src/farmbench/engine/finance-system.ts:187` calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` inside the standard finance system. |
| Effective | pass | `MARKET_REPORTS` map report ids to day and crops; `reportStepBps` is seeded on the `markets.report` stream and bounded by the published band; the step moves both `pricesCents` and `basePricesCents` so the evening close cannot discard it. |
| Observable / recoverable | pass | `appliedReports` plus `appliedReportBps` record once-per-year application; `marketRhythmAlerts` and bounded `NOTICE-MARKET-*` notices surface steps (daily notice cap 24). |
| Settled / durable | pass | `recordMarketClose` appends the close history used later by forecast calibration; the applied key `<reportId>@<yearIndex>` prevents repeat application. |
| Repeatable / economical | pass (technical) | A second year re-applies on the same day because the key includes `yearIndex`. |

## Trace

- Public tool/action: `manage_markets {action:'enable'}`; read-only `calendar` afterwards.
- Registration/availability: `marketRhythmToolEntries`; no state predicate.
- Handler: `invoke` case `enable` -> `enableMarketRhythm`.
- Engine mutation: `advanceMarketRhythmNight` applies report steps to `state.market.pricesCents`/`basePricesCents` and appends a bounded notice set.
- Scheduler/Night caller: `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 187).
- Persisted state/invariants: `MarketRhythmState {appliedReports, appliedReportBps?}` declared on `ExtendedSystemsState`.
- Observation/alert: `marketRhythmAlerts`.
- Ledger/NAV: no ledger entry; prices feed NAV marks and sale quotes.
- Exact symbols: `enableMarketRhythm`, `advanceMarketRhythmNight`, `reportStepBps`, `MARKET_REPORTS`, `appendBoundedMarketNotices`, `MARKET_NOTICE_DAILY_LIMIT`.

## Notes

No defect found in this stage. The report step is a real persistent repricing, not a one-day overlay.
