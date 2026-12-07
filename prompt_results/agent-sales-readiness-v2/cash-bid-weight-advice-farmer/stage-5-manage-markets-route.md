# Stage 5 — Manage-markets route

Gate: **Fully functional** for data; routes are intentionally read-only.

Do the `manage_markets action=bid` and `action=weight` dispatcher routes exist
and return real state, not just notices?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets` with `action` in `enable`/`calendar`/`bid`/`weight` |
| Registration | single `manage_markets` entry (`market-rhythm.ts:46-283`); no duplicate |
| Handler | switch on `action` (`market-rhythm.ts:65-279`) |
| Engine mutation | only `enable` mutates; `calendar`/`bid`/`weight` return state unchanged |
| Scheduler/Night caller | n/a |
| Persisted state | reads market/inventory/herd |
| Observation/alert | structured `data` objects, not notice strings |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` |
| Evidence | source-verified |

## Trace

All four actions are dispatched by one tool entry with no duplicate registration
(`rg "name: 'manage_markets'"` finds only `market-rhythm.ts:50`). `bid` and
`weight` return real structured data and validate their inputs with specific
codes (`UNKNOWN_CROP`, `UNKNOWN_LOT`, `UNKNOWN_ID`, `VALIDATION_ERROR`). They do
not mutate state by design; the payloads should say so explicitly (see
`findings-and-fixes.md#F03-3`).
