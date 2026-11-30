# Gate 4 — Propagating (loaders/attachments)

Real callers reach fields, crops, ditches/culverts/lanes/fences, drainage, workers, neighbors (via generic liability) and shared capacity; contamination and fire spread paths were not found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Construct order targeting a structure/asset id; field operations with the loader bound | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Asset-kind gating via `INFRASTRUCTURE_ASSET_KINDS`; field-access gating via `infrastructureBlocksField` | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#infrastructureBlocksField` |
| Handler | Construct completion fans out to structure + infrastructure asset writers | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction` |
| Engine mutation | Field-operation completion writes compaction/crop effects via `compactionUplift`; storm/flood writers damage machines and assets together | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage`, `#applyFloodAssetExposure`, `#applyStructureWeatherDamage` |
| Scheduler/Night caller | `advanceInfrastructureNight` propagates unrepaired-asset effects; failed assets block field access for all later orders | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `#failedInfrastructureCount`, `#infrastructureBlocksField` |
| Persisted state | Asset condition/failure flags; field compaction; worker fatigue/pay; violation liabilities | `src/farmbench/engine/labor.ts#fatigueGainForHours`, `#settleWorkerPay`, `src/farmbench/engine/compliance.ts#recordViolation` |
| Observation/alert | Drainage status (`get_drainage_status`), infrastructure status, storm notices | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Recovery action | `repair_tile` drainage repair; `inspectInfrastructureAsset` / `repairInfrastructureAsset`; shared crew/capacity re-planning | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Buyer/disposal gate | Damaged fields/assets valued through the same condition truth at sale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Repair, labor, violation and crop-loss effects settle once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — hydraulic-fluid/soil/water contamination spread caller; MISSING — loader-fire spread to assets/structures; neighbor spread exists only through the generic violation seam, with no loader-specific drift/damage writer. Recorded as F-L3..F-L5.

Verdict: **Partially functional**

Evidence class: source-verified
