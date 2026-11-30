# Gate 05 — Persistent

Ages, overdue stamps, wear hours, missed sessions, debt, and grade survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Phase close preserves all stamps | `src/farmbench/engine/facade.ts#endPhase` |
| Schema | Snapshot read restores persisted clocks | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Registration | Canonical order pins Night sequencing | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Tick runner applies fixed order | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | Cancel parity recorded per order | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` |
| Scheduler caller | Pause past cap cancels, never completes | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Machine hold days published | `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` |
| Observation | Notices carry their own year index | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Buyer gate | Hold-until-tick survives rollover | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Settlement | NAV reads persisted truth across years | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass. Evidence class: source-verified.
