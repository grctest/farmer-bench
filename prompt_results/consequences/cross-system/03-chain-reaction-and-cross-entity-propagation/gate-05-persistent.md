# Gate 5 — Persistent

Origin and propagated stamps survive their documented ticks, phases, and crop years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool silently clears propagated stamps | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Rollover does not re-gate stamps | `src/farmbench/engine/tick.ts#runTick` |
| Handler | Phase close preserves episode, lot, order records | `src/farmbench/engine/facade.ts#endPhase` |
| Engine mutation | Quarantine, withdrawal, and hold stamps retained | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Scheduler/Night caller | Cancelled orders stay cancelled past the cap | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Grade, hold, risk follow lot splits past day 365 | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Prior-year records year-indexed | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Recovery action | Paid breaks stamp once; residual retained | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Holds and refusals survive rollover | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Snapshots preserve propagated losses | `src/farmbench/persistence/run-store.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

Verdict: **Partially functional**
Evidence class: source-verified
