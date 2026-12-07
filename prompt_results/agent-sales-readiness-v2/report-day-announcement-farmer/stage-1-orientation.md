# Stage 1 — Orientation

Gate: **Fully functional**.

Does a tool expose the four report days and the current phase clock before any
sale is decided?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=calendar` (`market-rhythm.ts:72-80`); phase clock via `get_observation` |
| Registration | `marketRhythmToolEntries` (`market-rhythm.ts:46-283`), `manage_markets` |
| Handler | returns `MARKET_REPORTS` + current alerts (`market-rhythm.ts:76-79`) |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state | reads `state.extendedSystems.marketRhythm` for alerts |
| Observation/alert | report list + alert ids |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` |
| Evidence | source-verified |

## Trace

`MARKET_REPORTS` (`market-rhythm.ts:17-32`) is returned verbatim, so the agent
sees all four days (90, 190, 210, 250), their crops and bands. The phase clock
is in the normal observation. Orientation passes.
