# Gate 04 — Propagating

Neglect reaches cohorts, lots, shared equipment, fields, buyers and liabilities through real coupling paths.

## Trace tuple

- **Public tool/action and schema**: sale, processing, milking, work orders.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: cohort/lot fields derived from herd state.
- **Scheduler/Night caller**: `livestock`, `machinery`, `markets`.
- **Persisted coupling fields**: `InventoryLotState.sourceHerdId`/`origin.herdId`/`processingQuality`, `HealthEpisodeState.herdId`, `WorkOrderState.machineId`/`operatorId`, `MachineState`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]].
- **Recovery action**: treat/service.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/state/storage-state.ts#InventoryLotState]], [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]].
- **Evidence class**: source-verified.

## Assessment

- A sick/withdrawn herd gates every sale outlet through `livestockSaleGate`; processed lots carry `processingQuality` (grade, welfare, weight, health, diseaseActive) so removing the herd cannot upgrade the meat lot.
- Mortality writes a death movement and reduces head; deadstock disposal is charged through the waste duty path.
- A worn machine reduces shared capacity (`capacityResourcesForState`) and can ground work orders, delaying field operations.
- Milk lots carry `scc`, `milkFatPct`, `milkProteinPct`, `netPriceMultiplier` stamped at collection.

No propagation gap beyond the shared sale-gate distance issue already reported in audit 01 (F1 there); it is not re-counted here.

**Result: PASS.**
