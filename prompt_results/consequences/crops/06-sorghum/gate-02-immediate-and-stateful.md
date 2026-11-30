# Gate 2 — Immediate and stateful (sorghum)

The first material sorghum effect changes persisted stand, field/stress, work-order or lot state on sorghum's own profile.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` for `sorghum` (May 15–Jul 5) binds seed/field-work orders through the registry schemas; `CROP_IDS` contains `sorghum`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `isBoundWorkOrder` ensures only bound orders mutate the stand; the header-scope decision stays in the catalog/activation path, not the price path. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` |
| Handler | Plant completion writes the stand; spray completion writes residue/`infectionPressure`; harvest mints the grain lot via `harvestToInventory` (sorghum has no `straw_yielding` flag, so no straw lot is expected). | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | `createCropStand` seeds sorghum GDD/stage; `soilTemperatureGate` + `crustingEmergenceLossFraction` thin cold/crusted seedbeds (warm-seedbed gate); `frostKillFactor` writes Oct-tail frost loss immediately. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/timing-curves.ts#soilTemperatureGate`, `src/farmbench/engine/timing-curves.ts#frostKillFactor` |
| Scheduler/Night caller | Nightly agronomy + `runTick` persist the first mutation; `diseaseInfectionPressure` writes high-leaf-wetness pressure after skipped scouting. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure` |
| Persisted state | `F-001.cropStand` (stage/GDD at 10 °C base, 38 °C ceiling), `soil`, and at harvest the grain lot on sorghum's moisture profile persist; header mismatch is priced, not silently absorbed. | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` |
| Observation/alert | Late-window and frost facts are observable at order time; stand loss is visible in the next `buildObservation`. | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant rewrites the stand; corrective spray writes residue the same tick. | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | No lot at trigger time; later sale reads persisted grade/moisture/frost truth at 450¢/bu, never corn's 460¢/bu. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed, N, fuel post once per bound order; `computeNav` revalues the stand. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
