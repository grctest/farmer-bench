# Gate 1 — Triggerable and reachable (pumpkin)

Public planting, harvest, storage and sale paths can reach late planting, frost, skipped harvest, chilling and buyer refusal; profile strings alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public planting action | `plant_field` registered in tool registry | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Planting schema/validation | Arg normalization + validation before dispatch | src/farmbench/runner/tool-validation.ts#validateToolArgs (source-verified) |
| Dispatcher path | Single dispatch entry for all tools | src/farmbench/runner/dispatcher.ts#invokeTool (source-verified) |
| Catalog identity | `pumpkin` id, May 10–Jun 10 window, optimum May 15–30 | src/farmbench/catalog/data/crops/pumpkin.json (committed-artifact) |
| Window enforcement | Calibrated windows + yield factor per crop | src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor (source-verified) |
| Soil-temperature gate | Cold-soil planting gated, not merely warned | src/farmbench/engine/timing-curves.ts#soilTemperatureGate (source-verified) |
| Harvest action reachability | `harvest_field` + horizon days per crop | src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop (source-verified) |
| Storage action reachability | Holding-loss tools consume produce profile | src/farmbench/tools/registry/storage.ts (source-verified, calls `produceHoldingLoss`) |
| Sale action reachability | Spot/specialty sale tools call settled-price path | src/farmbench/tools/registry/markets.ts (source-verified, calls `settledLotPriceCents`) |
| Availability predicate | Tools gated by state, not always visible | src/farmbench/tools/registry.ts#availableToolsForState (source-verified) |

Verdict: **Pass** — every omission/failure in the matrix is reachable through a public tool path.
Evidence class: **source-verified**.
