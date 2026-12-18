# Stage 5 — Operation, capacity, operator and refuelling

**Verdict: Fully functional.** A harvest work order binds a qualified operator and configured combine, queues with an actionable activation path, charges one-hour header switches, and respects integer bushels/idempotency/rollback.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Harvest order binds qualified operator and configured machine | source-verified | `scheduler/index.ts#createSchedulerSystem`, `#operatorQualifiedForOperation`, `machineCapabilityVerdict` | pass |
| Queues with actionable activation when busy | source-verified | `registry-work-orders.ts#maybeActivateCropWorkOrder`, `withActivationView` → `activate_work_order`; `activateOperationWorkOrder` (`registry-work-order-activation.ts`) | pass |
| 6.1 m × 8 kph govern field-capacity plan | source-verified | `registry-work-orders.ts` headerRow 649–689, `planForZoneRequest` 690–707 | pass |
| `HEADER_SWITCH_HOURS` consumed switching corn ↔ grain header | source-verified | `machinery.ts#HEADER_SWITCH_HOURS`, `checkMachineConfigure` 955–961, activation 1120–1127, configure handler | pass |
| Integer bushel accounting | source-verified | `harvest.ts#harvestToInventory` `Math.round` + safe-integer checks (843–849); `applyHarvestCompletion` floor | pass |
| Idempotent completion / rejected order rolls back | source-verified | completion once-keys; `BIN_FULL` requeue with stand intact (`crop-completion-harvest.ts#680–724`); dispatcher atomic call | pass |
| Fuel reflects load / terrain | source-verified | `machinery.ts#machineFuelBurnL` (1552–1583), `#fuelBurnAgainstReserve` (1493); `machinery-system.ts` burn draw 413–420 | pass |
| Bin capacity gate on harvest | source-verified | `crop-completion-harvest.ts#695` `storageCapacityAvailable` → `BIN_FULL` with `sell_grain`/`build_structure` | pass |

## Complete trace

- **Exposed:** `start_work_order`/`harvest_field`, `activate_work_order`, `pause/resume/cancel_work_order`, `get_action_capacity`, `refuel`, `get_elevator_matrix`.
- **Reachable:** `operatorQualifiedForOperation` certification/fatigue gates; `capacityResourcesForState` derives crew/machine/truck slots from fleet+hands; `DUE_SERVICE`, `MACHINE_NOT_DELIVERED`, `MACHINE_IN_USE` refusals.
- **Executed:** scheduler dispatch (`createSchedulerSystem` → `runScheduler`) binds and progresses orders; `applyMachineWear`/odometer consume hours; fuel drawn above reserve floor; header switch hours queued as `switchHoursPending`.
- **Effective:** field plan `areaRateAcH` from header width/speed; completion mints `L-<order.id>` lot with quantity/value; `BIN_FULL` leaves stand and ledger untouched and requeues.
- **Observable:** `get_work_orders`, `get_action_capacity` (governingConstraint), proposed orders surface as work_order alerts naming enabling tool; `FUEL_RESERVE_LOW` alert.
- **Settled / durable:** posted fuel/wear ledger entries, once-keyed completion, invariants post-invoke.
- **Repeatability:** second season reuses same binding/queue path; no runtime probe.

Findings touching this stage: GH-03 (High — unowned header bindable at activation, see stage 2).
