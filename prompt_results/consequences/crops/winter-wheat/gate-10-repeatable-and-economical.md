# Gate 10 — Repeatable and economical (`winter_wheat`)

Gate verdict: **Partial (not re-probed)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Second cross-year season |
| Registration / availability | Stand clears on harvest; 730-day horizon advertised |
| Handler | Same handlers |
| Engine mutation | History bounded; soil/seedbank persist |
| Scheduler/Night caller | Same systems |
| Persisted state / invariants | Asserted per tick |
| Observation / alert | Same |
| Recovery action | Same |
| Buyer / disposal gate | Same |
| Ledger / NAV settlement | Same |
| Source symbol | `tick.ts#runTick` |
| Evidence class | source-verified structure |

## Assessment

A second cross-year season is structurally possible in a 730-day run. A 365-day scored run cannot reach the harvest at all: the source-derived window is absolute days 492–507 at yearIndex 1 (run days 127–142), and `requiredHarvestHorizonDays` returns 730 (`run-config.ts:103-116`). That is a coverage/economic asymmetry, not a crash. Runtime terminal-state behaviour was **not re-probed**.
