# Gate 3 — Progressive and bounded

Severity and clocks worsen with exposure under published clamps; no unbounded integer or arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated omission needs no tool; time is the trigger | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate gates elapsed-time degradation | `src/farmbench/engine/tick.ts#runTick` |
| Handler | Tick handler advances clocks each Night | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Engine mutation | Weed seedbank, carryover decay, wear advance with bounds | `src/farmbench/engine/agronomy.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover` |
| Scheduler/Night caller | Standard systems run in canonical order each tick | `src/farmbench/engine/facade.ts#createStandardSystems` |
| Persisted state | Compaction uplift, seedbank, wet-hours carry clamps | `src/farmbench/engine/crop-completion.ts#compactionUplift`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Deadline projections show worsening trend | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | Recovery applies bounded gain; history retained | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Grade path consumes degraded quality | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Spoilage/shrink losses settle as integers | `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#grainNightShrinkLoss` |

Verdict: **Partially functional**
Evidence class: source-verified
