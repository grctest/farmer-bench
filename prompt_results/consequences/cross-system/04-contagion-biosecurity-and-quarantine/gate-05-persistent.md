# Gate 5 — Persistent

**Verdict: Partially functional (source-verified).**

Episode, standstill, withdrawal and residue survive their boundaries through absolute ticks and
year stamps; the herd disease countdown's year-boundary handling is asserted but not fully proven.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `manage_livestock`, `sell_product` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | treatment records; lot `residueTestResult`/`lotHoldUntilTick` |
| Scheduler / Night caller | `runTick` |
| Persisted state | `HealthEpisodeState.startedYearIndex`, `TreatmentRecord.startedTick`, `InventoryLotState.lotHoldUntilTick` |
| Observation / alert | `namedDeadlines` |
| Recovery action | treatment / re-test |
| Buyer / disposal gate | withdrawal + hold |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Evidence class | source-verified |

## Notes
- Absolute stamps (`startedYearIndex`, tick-based withdrawal, lot hold tick) survive day-365 rollover.
- `HerdDiseaseState.daysRemaining` is a relative countdown with no year stamp of its own
  (`herd-care-state.ts:77-88`); its year-boundary survival depends on the Night decrement and on the
  paired `HealthEpisodeState`. This is a **documented gap** (see `verification.md`), not a proven failure.
- `residueTestResult` is replay-stable (persisted outcome), so a retry reads the same result
  (`storage-state.ts:175-187`).
