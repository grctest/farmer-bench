# Gate 1 — Triggerable and reachable (barley)

Public planting, fertiliser, harvest, drying and sale paths can reach every omission and failure; the malting flag alone does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public planting action | `plant_field` registered | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Dispatcher path | Single dispatch entry | src/farmbench/runner/dispatcher.ts#invokeTool (source-verified) |
| Catalog identity | `barley`, Mar 20–Apr 25, optimum Mar 25–Apr 10, stubble/straw flags | src/farmbench/catalog/data/crops/barley.json (committed-artifact) |
| Fertiliser action | N application reaches protein response | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen (source-verified) |
| Window enforcement | Calibrated windows + yield factor | src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor (source-verified) |
| Harvest action | `harvest_field` + horizon days | src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop (source-verified) |
| Drying action | Dryer batch planning live | src/farmbench/engine/drying.ts#estimateDrying (source-verified) |
| Storage action | Wet-holding clocks advancable | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Sale actions | Malting/feed outlets call settled price | src/farmbench/tools/registry/markets.ts (source-verified) |
| Availability predicate | State-gated tool visibility | src/farmbench/tools/registry.ts#availableToolsForState (source-verified) |

Verdict: **Pass** — every omission/failure is reachable through a public path.
Evidence class: **source-verified**.
