# Gate 10 — Repeatable and economical

A second lactation/season reaches a terminal state without harness faults; guard paths that are live fail safely while helper-only seams fail absent.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full lactation replayable via public tools + Night ticks | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability | Grounded/broken assets refuse binding instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Unserviceable cooler blocks storage rather than corrupting | `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` |
| Engine mutation | Lay-up returns machines next season without phantom slots | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Scheduler/Night caller | Health/work Night passes terminate deterministically | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` |
| Persisted state | Year rollover preserves health/SCC/debt without reset | `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Observation/alert | Second-season alerts re-arm from persisted truth | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Recovery | Support costs post separately from output value | `src/farmbench/engine/shop.ts#openRepairJob` |
| Buyer/disposal | Distressed resale available in later seasons | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Multi-season NAV reconciles without compounding | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

MISSING — economical separation for unwired seams: bootstrap planning, incident
cleanout, fire-cleanup and spill-containment quoting have no live cost path, so their
support economics cannot be distinguished from free.

Verdict: Partial
Evidence class: source-verified
