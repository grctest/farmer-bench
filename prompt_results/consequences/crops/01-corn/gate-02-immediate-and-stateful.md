# Gate 2 — Immediate and stateful (corn)

The first material effect of a neglected or mistimed corn action changes persisted stand, field soil/water, pest/weed, work-order or inventory/lot state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `spray_field`, `fertilize_field`, `harvest_field` and bin-entry tools publish schemas through `exportToolSchemas`; each carries field id, crop id and order effect data. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | `availableToolsForState` keeps field tools visible for `F-001`; store tools are registered in `storageToolEntries` and gated by bin capacity. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Handler | `applyCropWorkOrderCompletion` dispatches plant/spray/fertilize/harvest into typed completion handlers; each is keyed by order id so replay does not double-apply. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Plant sets stand population and plant day; frost/crusting adjust survival; `applyCropNutrientUptake` debits soil pools; `advancePestPressure` writes `infectionPressure`; `advanceWeedSeedbank` writes `weedSeedbank`; `harvestToInventory` mints a graded lot with moisture and dockage. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | The scheduler fires completion; `createAgronomySystem` calls `advancePestPressure` and `advanceWeedSeedbank` each tick; `settleAgronomyCharges` posts discovered costs at end of tick. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |
| Persisted state | `F-001.cropStand.gddAccrued`/`stage`, `F-001.soil.nitrogenKgHa`/`weedSeedbank`, `state.pests` pressure, and an `inventory` lot with `moisturePct`/`grade` are persisted before the next tick. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/pests.ts#pestGraduatedLossShare` |
| Observation/alert | `buildObservation` publishes field status, weed/resistance and storage-risk alerts from the same persisted fields; `pestObservationAlerts` is folded into observation. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Replant, corrective spray, fertilizer and drying are distinct paid orders that mutate the same state fields rather than restoring a snapshot. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Buyer/disposal gate | The harvested lot's grade/moisture is read at sale by `effectiveGradeForLot`; no caller label changes the persisted lot. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Seed and input costs post at binding; harvest posts inventory; `computeNav` values standing and stored crop; `assertStateInvariants` checks quantities. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Immediate-state verdict: stand death from a V6 frost, a thin crust-reduced stand, a pest-pressure debit, a soil-N debit and a graded wet lot are all persisted mutations, not notices. The advisory-only `applyFieldOperationCompletion` residue path still writes residue/compaction state.

Verdict: Fully functional
Evidence class: source-verified
