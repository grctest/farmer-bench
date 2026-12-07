# Stage 2 — Rhythm enabling

Gate: **Fully functional** (the prompt's "off by default" premise is false for
session runs).

Does `enableMarketRhythm` exist as a tool action, and is rhythm state on in a
default seeded run?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=enable` (`market-rhythm.ts:66-71`) |
| Registration | `marketRhythmToolEntries` (`market-rhythm.ts:46-283`) |
| Handler | `enableMarketRhythm(state)` (`market-rhythm.ts:71-80`) |
| Engine mutation | sets `extendedSystems.marketRhythm = { appliedReports: [] }` |
| Scheduler/Night caller | `createSession` calls `enableMarketRhythm` (`dispatcher.ts:392`) |
| Persisted state | `MarketRhythmState.appliedReports` (`market-rhythm.ts:48-50`) |
| Observation/alert | `marketRhythmAlerts` (`market-rhythm.ts:185-207`) |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` |
| Evidence | source-verified |

## Trace

There are two entry paths: the explicit tool action and automatic stamping in
`createSession` (`dispatcher.ts:386-392`), which records
`marketRhythmEnabledBy` as `preexisting` or `createSession`. Any run that enters
a session therefore has rhythm **on**. Only a raw run that never creates a
session keeps it off. The prompt's suspect seam ("optional and off by default")
is therefore only true for raw runs.
