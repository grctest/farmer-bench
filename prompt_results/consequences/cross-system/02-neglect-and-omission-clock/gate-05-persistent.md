# Gate 5 — Persistent

Ages, overdue stamps, wear hours, missed sessions, debt, and grade survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool silently clears accumulated clocks | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Rollover does not re-gate stamps | `src/farmbench/engine/tick.ts#runTick` |
| Handler | Phase close preserves care and service records | `src/farmbench/engine/facade.ts#endPhase` |
| Engine mutation | Auto-resume cancels past cap instead of erasing debt | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Scheduler/Night caller | Service debt survives repair; hours not rewound | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Persisted state | Care ages, missed sessions, wear, liability stamps retained | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Deadlines stay visible until resolved or irreversibly passed | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | Repair costs once; odometer and history remain | `src/farmbench/engine/machinery-system.ts#applyMachineWear` |
| Buyer/disposal gate | Damaged grade and withdrawal hold into next year | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Snapshots and digests preserve the debt | `src/farmbench/persistence/run-store.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

Verdict: **Partially functional**
Evidence class: source-verified
