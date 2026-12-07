# Stage 3 — Report schedule

Gate: **Fully functional**.

Does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=calendar` |
| Handler | `MARKET_REPORTS` (`market-rhythm.ts:17-32`) |
| Engine mutation | none |
| Scheduler/Night caller | `advanceMarketRhythmNight` filters by `report.day === clock.day` (`market-rhythm.ts:90-94`) |
| Persisted state | `appliedReports` keyed `${id}@${yearIndex}` |
| Observation/alert | returned by calendar |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` |
| Evidence | source-verified |

## Trace

Exactly four entries: `planting_intentions` day 90 (90 bps), `crop_progress`
day 190 (120 bps), `supply_demand` day 250 (180 bps), `livestock_on_feed`
day 210 (140 bps). Each carries crops and a band. The `id@yearIndex` marker
(`market-rhythm.ts:92-93`, `120-123`) makes each report pay at most once a year.
