# Gate 04 — Propagating

Real paths reach neighboring bins and silos, shared lots, field source, trucks, elevator, buyers, workers, and liabilities; dust-explosion and hydraulic-spill spread have no dedicated seam.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Haul, store, and market tools couple field, bin, truck, and elevator | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Elevator intake capped at daily bu limit; standing basis priced | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Handler | Haul completion carries provenance (wet clock, drying fee, origin structure) | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Engine mutation | Mixing decision spreads spoilage share and dockage across co-located lots | `src/farmbench/engine/storage-logistics.ts#binMixingDecision`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageLoss`, `src/farmbench/engine/elevator.ts#binMixingDockageCents` |
| Scheduler/Night caller | Failed-bin factor and weather damage spread to held lots and structures | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` |
| Persisted state | Lots share `storageStructureId`; flood protection and damage flags persist | `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` |
| Observation/alert | Moisture/grade truth follows the lot into elevator and market views | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition` |
| Recovery action | Transfer moves lots between structures; repair restores condition | `src/farmbench/engine/storage-logistics.ts#transferGrainLot`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal gate | Effective grade and settled price read shared lot truth at every outlet | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | MISSING — dust-explosion chain to structure, worker, and liability state | MISSING — no dust/fire propagation seam; see F-06-01 |

Verdict: Partially functional

Evidence class: source-verified
