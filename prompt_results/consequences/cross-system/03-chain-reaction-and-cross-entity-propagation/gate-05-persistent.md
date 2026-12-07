# Gate 5 — Persistent

**Verdict: Fully functional (source-verified).**

Origin and propagated stamps survive their documented ticks, phases and crop years.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `spray_field`, `manage_storage`, `move_herd` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | standing write; `wetHoldingHours`; `movements` record |
| Scheduler / Night caller | `runTick` |
| Persisted state | neighbour `standing`, lot clock/grade, movement records, `HealthEpisodeState.startedYearIndex` |
| Observation / alert | `namedDeadlines` |
| Recovery action | paid break |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Evidence class | source-verified |

## Notes
`HealthEpisodeState` carries absolute `startedYearIndex`/`startedDay` and an optional `endedYearIndex`/
`endedDay`, plus `materialLotId` as the idempotency-key root shared by the Night stamper and the sale
gate (`foundation-seams.ts:548-567`). Neighbour standing and lot clocks are ordinary persisted fields.
