# Gate 10 — Repeatable and economical

A multi-season run reaches terminal state without harness faults; support-cost evidence stays separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Multi-season run | 730-day run reaches terminal state | src/farmbench/engine/weather.ts#climateRegimeForYear |
| Regime continuity | coherent multi-year sequences | src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence |
| Harness safety | guard paths fail safely | src/farmbench/runner/dispatcher.ts#invokeTool |
| Replay stability | seeded replay reproduces weather | src/farmbench/engine/weather.ts#dailyWeather |
| Invariant holds | invariants hold in year two | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Support split | support cost separate from viability | src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS |
| Advisory split | projection ids never settle cash | src/farmbench/engine/soil-grading.ts#COMPACTION_PROJECTION_ID |
| Carryover split | carryover id drives persistence | src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID |
| NAV durable | NAV stable across replay | src/farmbench/engine/scoring.ts#computeNav |
| Terminal state | run ends without harness fault | src/farmbench/engine/scheduler/index.ts#runScheduler |

Verdict: Pass

Evidence class: source-verified
