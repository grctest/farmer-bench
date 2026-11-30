# Gate 2 — Immediate and stateful (oats)

The first material oats effect changes persisted stand, field/pest, work-order or grain/straw lot state on the 32 lb/bu basis.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spring `plant_field` for `oats` binds 2.5 bu/ac of seed through the registry schemas; the bushel basis resolves through `SEED_BUSHEL_CROP`, not a 56/60 lb/bu default. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` |
| Registration/availability predicate | `isBoundWorkOrder` ensures only bound orders debit seed bushels and mutate the stand. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Handler | Plant completion writes the stand; spray completion writes residue/`infectionPressure`; harvest completion mints grain + straw lots via `harvestToInventory`. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | `createCropStand` seeds oats GDD/stage; `soilTemperatureGate` + `crustingEmergenceLossFraction` thin frozen/crusted seedbeds; `frostKillFactor` writes boot-frost stand loss immediately. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/timing-curves.ts#soilTemperatureGate`, `src/farmbench/engine/timing-curves.ts#frostKillFactor` |
| Scheduler/Night caller | Nightly agronomy + `runTick` persist the first mutation; `diseaseInfectionPressure` writes cool-wet disease pressure after skipped scouting. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure` |
| Persisted state | `F-001.cropStand` (stage/GDD at 4.4 °C base), `soil` (compaction, `weedSeedbank`), and at harvest grain/straw lots on the 32 lb/bu basis persist; nurse-crop termination mints no grain lot. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | Frozen-seedbed and frost facts are observable at order time; stand loss is visible in the next `buildObservation`. | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant rewrites the stand with a fresh 2.5 bu/ac debit; corrective spray writes residue the same tick. | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | No lot at trigger time; later sale reads persisted grade/moisture/mould truth at the 400¢/bu reference. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Seed bushels, N, fuel post once per bound order; `computeNav` revalues the stand. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
