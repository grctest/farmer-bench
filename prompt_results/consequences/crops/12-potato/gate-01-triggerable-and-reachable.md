# Gate 1 — Triggerable and reachable (potato)

Public planting, spray, harvest, cure and sale paths can reach every omission and failure; flag strings alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public planting action | `plant_field` registered | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Dispatcher path | Single dispatch entry | src/farmbench/runner/dispatcher.ts#invokeTool (source-verified) |
| Catalog identity | `potato`, Mar 25–May 5, optimum Apr 5–25, 1,350 GDD | src/farmbench/catalog/data/crops/potato.json (committed-artifact) |
| Scoped machines | Planter/harvester catalog entries exist | src/farmbench/catalog/data/equipment.json (committed-artifact) |
| Machine-scope check | Header/crop coverage check live | src/farmbench/engine/machinery.ts#headerCoversCrop (source-verified) |
| Machine configure | Configure gate live | src/farmbench/engine/machinery.ts#checkMachineConfigure (source-verified) |
| Harvest action | `harvest_field` + horizon days | src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop (source-verified) |
| Cure path | Cure outcome computed on lots | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Sale actions | Contract/specialty tools call settled price | src/farmbench/tools/registry/markets.ts (source-verified) |
| Availability predicate | State-gated visibility | src/farmbench/tools/registry.ts#availableToolsForState (source-verified) |

Verdict: **Pass** — every omission/failure is reachable through a public path.
Evidence class: **source-verified**.
