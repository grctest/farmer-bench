# Gate 05 — Persistent

Origin and propagated stamps survive their documented ticks, phases, and crop years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Phase close preserves hop stamps | `src/farmbench/engine/facade.ts#endPhase` |
| Schema | Snapshot round-trips all carriers | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Registration | Canonical order pins sequencing | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Fixed-order tick runner | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | Episode year stamp survives rollover | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Scheduler caller | Cancel parity recorded per order | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` |
| Persisted state | Hold-until-tick survives splits | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Observation | Notices carry year index | `src/farmbench/engine/state/record-state.ts#NoticeState` |
| Buyer gate | Liability legacy persists year to year | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Settlement | Forced-liquidation basis stable | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Pass. Evidence class: source-verified.
