# 5. Operation and capacity

## Scope

6.1 m × 8 kph ceiling, combine tank/unloading/operator hours, scheduler
queueing, `HEADER_SWITCH_HOURS` consumption, integer bushels, idempotent
completion, rollback on rejection.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Capacity uses header width/speed | `registry-work-orders.ts` `capacityRow` → `planForZoneRequest` → `planOperation` | source-verified | pass |
| Caller width/speed cannot inflate capacity | `ignoredArgs` echoes `implementWidthM`/`speedKmh` whenever a catalog capacity row exists | source-verified | pass |
| Harvest work order binds qualified operator + combine | `registry-work-order-activation.ts` operator resolution uses `workerAvailable`; `machine-capability.ts` checks the combine and bound header | source-verified | pass |
| Busy machine/operator queues with actionable activation | `workOrders.status = 'queued'`, `activate_work_order`; `paused_operator` alert; `get_action_capacity` | source-verified | pass |
| Header switch hours consumed | `switchHoursPending` added at activation and charged to operator hours; configure also charges operator `hoursWorked` | source-verified | pass |
| Combine tank capacity respected | `grainTankCapacityBu`/`grainTankBu` on the combine; unload path `unload_grain` | source-verified | pass |
| Integer bushel accounting | `harvestToInventory` rounds `quantity` and asserts safe integer; `applyCombineLoss` floors | source-verified | pass |
| Idempotent completion | deterministic lot id `L-<order.id>`; `hasCombineLossApplied`; work-order completion guard | source-verified | pass |
| Rejected work order rolls back | handlers return the original `state` on any refusal before mutation | source-verified | pass |
| Committed expectations | `machinery-labour-configuration.test.ts`, `protection-harvest-dispatcher.test.ts` | committed-artifact | expectation only |

## Full trace

- **Exposed tool:** `harvest_crop` (field_work), `activate_work_order`,
  `unload_grain`, `get_action_capacity`, `get_machinery_status`.
- **Handler:** `createOperationWorkOrder` (`registry-work-orders.ts`) builds
  the plan; `maybeActivateCropWorkOrder`/`activateOperationWorkOrder`
  (`registry-work-order-activation.ts`) binds.
- **Engine mutation:** `createWorkOrder` (`scheduler/work-orders.ts`) appends
  an order; activation stamps `machineId`, `operatorId`, `status`,
  `switchHoursPending`, `switchKm`.
- **Scheduler/Night:** `scheduler/index.ts` advances the order using
  `machineWorkRateFactor` and `plan.areaRateAcH`; capacity from
  `scheduler/capacity.ts#capacityResourcesForState`.
- **Persisted state:** order `status`, `operatorId`, `machineId`,
  `configuredHeaderId`, `totalDistanceKm`, `remainingDistanceKm`;
  machine `grainTankBu`.
- **Observation/alert:** work order alerts surface queued orders and name
  `activate_work_order`; `paused_operator` with `machine breakdown` names
  `repair_machine`.
- **Ledger/NAV:** operator wage hours settle at Night; fuel posts per tick;
  grain enters inventory and NAV.
- **Evidence class:** source-verified.

## Stage verdict

**Fully functional (source-verified).** Capacity math, scheduling, operator
binding, switch time and integer/idempotent settlement are wired. The header
ownership bypass (GH-03) is recorded in Stage 2 but affects binding here too.
