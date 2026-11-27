# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional.** Seed, operator hours and wear are charged, but the planter's defining 12.2 m / 9 ac/h capacity is not used: work-order rate comes from caller-supplied/default 6 m × 6 kph × 0.8 efficiency.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| 12.2 m / 9 ac/h governs acres/day | `createOperationWorkOrder` uses `implementWidthM` default 6, `speedKmh` default 6, `baseEfficiency` 0.8 `tools/registry-work-orders.ts:316-320`; `planOperation` `engine/physics.ts:66-99`; `advanceWorkOrder` `engine/scheduler/work-orders.ts:847,863` | source-verified | FAIL (F2) |
| Catalog rate consumed anywhere | `acres_per_hour` only in `catalog/economics.ts:148-163` (provisioning estimate); `working_width_m` only in transport width `registry-work-order-activation.ts:877-879` | source-verified | FAIL (F2) |
| Seed debited on order | `consumeSeedInventoryForPlantOrder` `tools/registry-work-order-planting.ts:1049-1057` | source-verified | PASS (but see F8) |
| Operator hours / productive hours | `machineWorkRateFactor` and slip `engine/scheduler/index.ts:593-620` | source-verified | PASS |
| Seed buffer for 9 ac/h | No `seed buffer` gate found for planter; seed inventory gate is whole-order (`requireSeedInventoryForPlantOrder` `:1047`) | source-verified | FAIL (F2/F8) |
| Travel/attach time charged | `checkMachineConfigure` `engine/machinery.ts:514-523`; `SWITCH_TRAVEL_KMH` | source-verified | PASS |
| Diesel through tractor, no phantom implement fuel | `fuel_capacity_l: null` `equipment.json:137`; `machineFuelBurnL` via tractor `engine/machinery-system.ts:192-203`; `workOrderFuelBurnL` `engine/scheduler/index.ts:1566-1576` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema:** `plant_field` (`tools/registry/field-work.ts:90-113`), schema admits `seedUnits`, `implementWidthM`, `speedKmh`, `fieldId`, `crop` (`tools/input-schema-fallbacks.json`). `refuel` action `refuel` (`tools/registry/machinery-logistics.ts:182-199`) applies only to machines with `fuelTankL`.
- **Registration / availability predicate:** `fieldWorkToolEntries` `tools/registry.ts:134`; `machineryToolEntries` `tools/registry.ts:169`; capacity gate `engine/scheduler/capacity.ts`.
- **Handler:** `createPlantingWorkOrder` `tools/registry-work-order-planting.ts:385-1123`; `createOperationWorkOrder` `tools/registry-work-orders.ts:280-354`; rate plan `:316-326`.
- **Engine mutation:** seed inventory consumed `:1049-1057`; work order stores `areaRateAcH` from plan `engine/scheduler/work-orders.ts:445`; `advanceWorkOrder` acres = hours × areaRateAcH `:847,863`.
- **Scheduler / Night caller:** `runScheduler` `engine/scheduler/index.ts:1538-1546`; `postWorkOrderCosts` `:1579-1585`; `createMachinerySystem` fuel draw `engine/machinery-system.ts:192-258`.
- **Persisted state + invariants:** `WorkOrderState.progressPct`, `areaRateAcH` `engine/scheduler/work-orders.ts:298-301`; `assertCoverageInvariants`; machine value bounds `engine/state/invariants.ts:896-904`.
- **Observation / alert:** `get_action_capacity`, `get_work_order_status`, `pendingInputs` `engine/observe.ts#buildObservation`.
- **Ledger / NAV settlement:** seed expense posted once `postPlantingSeedExpense` `tools/registry-work-order-planting.ts:1069-1081`; fuel `workOrderFuelBurnL` `engine/scheduler/index.ts:1566-1576` (tractor regime only).
- **Exact source symbols:** `tools/registry-work-orders.ts#createOperationWorkOrder:316`; `engine/physics.ts#planOperation:33`; `engine/scheduler/work-orders.ts#advanceWorkOrder:832`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder:385`; `engine/machinery.ts#machineFuelBurnL:971`.
- **Evidence class:** source-verified; no runtime probe; no seed-specific capacity claim.
