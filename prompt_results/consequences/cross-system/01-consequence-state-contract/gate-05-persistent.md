# Gate 5 — Persistent

Cause, severity, clocks, stamps, and history survive their documented ticks, phases, and crop years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool erases stamps; end-phase closes rounds only | `src/farmbench/engine/facade.ts#endPhase` |
| Registration/availability predicate | Rollover does not re-gate persisted stamps | `src/farmbench/engine/tick.ts#runTick` |
| Handler | Dispatcher close-phase preserves state records | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Auto-resume cancels past cap instead of completing | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#AUTO_CANCEL_PAUSED_DAYS` |
| Scheduler/Night caller | Night stale-cancel path shares the same helper | `src/farmbench/engine/operational-rule-helpers.ts#autoResumeAllowed` |
| Persisted state | Absolute ordinals and idempotency stamps retained | `src/farmbench/engine/state/record-state.ts#NoticeState`, `src/farmbench/engine/state/nav.ts#navFor` |
| Observation/alert | Prior-year notices carry year index, never read as current | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Recovery action | Repair/drying stamps once; residual damage retained | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Holds and withdrawal survive rollover | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Snapshots hash state+ledger; read recomputes digest | `src/farmbench/persistence/run-store.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

Verdict: **Partially functional**
Evidence class: source-verified
