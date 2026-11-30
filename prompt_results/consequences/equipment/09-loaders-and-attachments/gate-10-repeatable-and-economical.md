# Gate 10 — Repeatable and economical

A second season terminates without harness faults; live guards fail safely while helper-only guards fail absent rather than safe.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full season replayable through public tools and Night ticks | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability | Grounded machines refuse binding instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Incompatible implements refused, never crash the order | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Engine mutation | Lay-up returns machines next season without phantom capacity | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Scheduler/Night caller | Scheduler completes or pauses orders deterministically | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Persisted state | Year rollover preserves wear/debt/defects without reset | `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Observation/alert | Second-season alerts re-arm from persisted state | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Support costs (service, parts, cleanup) post separately | `src/farmbench/engine/shop.ts#openRepairJob` |
| Buyer/disposal | Distressed resale remains available in later seasons | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Multi-season NAV reconciles without compounding | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

MISSING — safe failure of unwired guards: `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` /
`LOADER_TRAINING_REQUIRED` refusals never fire, so the economical path (correct
attachment, rated load, trained operator) shows no cost advantage over abuse.

Verdict: Partial
Evidence class: source-verified
