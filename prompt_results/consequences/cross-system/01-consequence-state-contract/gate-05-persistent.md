# Gate 05 — Persistent

Cause, severity, clocks, stamps, and history survive their documented ticks, phases, and crop years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Year rollover path keeps stamps, never re-ages | `src/farmbench/engine/facade.ts#endPhase` |
| Schema | Snapshot schema round-trips persisted fields | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Registration | Canonical system order fixes Night sequencing | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Tick runner applies systems in fixed order | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | Weed seedbank advances with persisted carry | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler caller | Cancel parity recorded per order kind | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` |
| Persisted state | Service-credit year stamp survives rollover | `src/farmbench/engine/state/field-state.ts#FieldState` |
| Observation | Notice carries its own year index | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Buyer gate | Hold-until-tick survives splits and rollover | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Settlement | NAV computed on persisted, not projected, truth | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass. Evidence class: source-verified.
