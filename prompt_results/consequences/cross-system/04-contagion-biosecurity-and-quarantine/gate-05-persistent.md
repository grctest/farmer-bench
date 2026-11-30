# Gate 05 — Persistent

Episode, standstill, quarantine, withdrawal, residue, and hold survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Phase close preserves stamps | `src/farmbench/engine/facade.ts#endPhase` |
| Schema | Snapshot round-trips stamps | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Registration | Canonical order pins Night | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Fixed-order tick runner | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | Episode year stamp persists | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Scheduler caller | Honey hold tied to tick clock | `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` |
| Persisted state | Lot hold active across splits | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Observation | Notices carry year index | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Buyer gate | Apiary block reads hold | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Settlement | NAV reads persisted truth | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass. Evidence class: source-verified.
