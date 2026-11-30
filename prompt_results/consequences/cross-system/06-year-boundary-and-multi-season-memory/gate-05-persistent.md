# Gate 05 — Persistent

Gate 5 requires that every listed stamp survives tick, phase and day-365 rollover for its documented duration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Tick survival | Stamps survive tick and phase close | `src/farmbench/engine/tick.ts#runTick` |
| Phase survival | Phase close does not heal stored effects | `src/farmbench/engine/facade.ts#endPhase` |
| Day-365 survival | Seedbank, carryover and compaction survive day 365 | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Compaction id | Carryover re-emits with a stable id | `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID` |
| Projection label | Advisory projection carries a distinct label and writes nothing | `src/farmbench/engine/observe-alerts.ts#COMPACTION_PROJECTION_ID` |
| Block survival | Block age and care debt survive rollover | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Lot survival | Lot grade and shrink survive splits and rollover | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Debt survival | Payables and overdraft markers survive rollover | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Standing survival | Standing keys and marks survive reload | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` |
| Snapshot survival | Snapshots preserve stamps across replay | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |

Verdict: Pass

Evidence class: source-verified
