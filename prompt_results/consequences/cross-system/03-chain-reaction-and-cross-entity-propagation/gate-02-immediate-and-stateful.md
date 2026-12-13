# Gate 02 — Immediate and stateful

The first effect changes a persisted health, quality, condition, capacity, water or liability field.

## Trace tuple

- **Public tool/action and schema**: the origin triggers from gate 01.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler → engine mutation**: see table.
- **Scheduler/Night caller**: origin system slot.
- **Persisted state**: see table.
- **Observation/alert**: derived from the persisted field.
- **Recovery action**: the paid break (gate 07).
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: see table.
- **Evidence class**: source-verified.

## Assessment

| Origin failure | First persisted mutation | Writer |
|---|---|---|
| Sick animal bought in | `HealthEpisodeState`, `HerdState.disease`, `quarantineUntilDay` | [[src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode]] (episode stamper) |
| Wet grain harvested | `InventoryLotState.moisturePct`, `wetHoldingHours`, `donRiskPct` | harvest completion / [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]] |
| Machine breaks | `MachineState.condition`, grounded/out-of-service, order status | [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/machinery.ts#breakdownHazard]] |
| Pipe bursts | `FieldState` burst record / water applied | [[src/farmbench/engine/water-rights.ts#applyBurstToField]] |
| Drift complaint | `NeighbourState.standing`, complaint record | [[src/farmbench/engine/community.ts#recordDriftComplaint]] |
| Owner/worker injury | worker injury state, fatigue | [[src/farmbench/engine/labor-system.ts#rollInjury]], [[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]] |

Every origin writes a persisted carrier; no origin is notice-only.

**Result: PASS.**
