# Gate 1 — Triggerable and reachable (dry bean)

Public planting, harvest, drying, storage and sale paths can reach every omission and failure; the `storage_sensitive` flag alone does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public planting action | `plant_field` registered in tool registry | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Dispatcher path | Single dispatch entry for all tools | src/farmbench/runner/dispatcher.ts#invokeTool (source-verified) |
| Catalog identity | `dry_bean`, May 15–Jun 20, optimum May 25–Jun 5, `storage_sensitive` | src/farmbench/catalog/data/crops/dry_bean.json (committed-artifact) |
| Window enforcement | Calibrated windows + yield factor per crop | src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor (source-verified) |
| Harvest action | `harvest_field` + horizon days per crop | src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop (source-verified) |
| Drying action | Dryer batch planning with max-temp cap | src/farmbench/engine/drying.ts#planDryerBatch (source-verified) |
| Heat-cap lookup | Bean ceiling via max-temp helper | src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop (source-verified) |
| Storage action | Wet-holding clocks advancable via Night | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Sale actions | Spot/coop/food-hub tools call settled price | src/farmbench/tools/registry/markets.ts (source-verified) |
| Availability predicate | Tools gated by state | src/farmbench/tools/registry.ts#availableToolsForState (source-verified) |

Verdict: **Pass** — every omission/failure is reachable through a public path.
Evidence class: **source-verified**.
