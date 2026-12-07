# Stage 5 — Nightly advance

Gate: **Reachable and executed**, but its effect is not durable (see stage 8).

Does `advanceMarketRhythmNight` have a live caller during the 365-day loop?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; internal Night pass |
| Handler | `advanceMarketRhythmNight` (`market-rhythm.ts:83-138`) |
| Engine mutation | rewrites `market.pricesCents`, records a close, appends `appliedReports` |
| Scheduler/Night caller | `createFinanceSystem` Night run, `finance-system.ts:199`; system registered `systems.ts:216` |
| Persisted state | `extendedSystems.marketRhythm.appliedReports` (`market-rhythm.ts:119-124`) |
| Observation/alert | `MARKET_REPORT` notices (`market-rhythm.ts:126-136`) |
| Ledger/NAV settlement | none here |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` |
| Evidence | source-verified |

## Trace

The function returns early unless rhythm is enabled (`market-rhythm.ts:88`)
and has no market (`market-rhythm.ts:95`). In a session run rhythm is enabled
(stage 2), and `createFinanceSystem` calls it every Night. So the path is live
and the `appliedReports` marker prevents double application.

Important: it runs in the **Night** phase, i.e. after that day's evening close,
and it mutates only `pricesCents` (not `basePricesCents`) (`market-rhythm.ts:103-113`).
