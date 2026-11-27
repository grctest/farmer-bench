# Stage 4 — Scheduling, capacity, queue wait and fuel

This stage checks driver-hour budgeting, fatigue accrual, elevator queue wait as real consumed time, the 5 L fuel reserve as a stranding constraint, night recovery persistence, and multi-stop shift overflow.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| `capacityResourcesForState` budgets driver capacity | source-verified | `engine/scheduler/capacity.ts:80-110` | Partial (headcount slots, not hours) — LOG-008 |
| `updateWorkerDay` accrues fatigue/pay | source-verified | `engine/labor.ts:81-102`; `engine/labor-system.ts:734-740` | Pass |
| Elevator queue wait consumes real time / delays receivable | source-verified | `engine/elevator.ts:407-430`; `tools/registry/logistics.ts:1058-1080` | Pass |
| 5 L reserve can strand a load | source-verified | `engine/machinery.ts:818-932`; `engine/machinery-system.ts:253-288` | Pass (regime-gated) |
| Night recovery persists | source-verified | `engine/labor-system.ts:583-623,1069-1071`; `engine/workforce.ts:302-418` | Pass |
| Multi-stop day cannot silently exceed shift | source-verified | `engine/scheduler/index.ts:468-679`; `engine/labor.ts:190-198` | **Fail — LOG-008** |

## Full trace

**Public tool/action + exact schema.** `get_action_capacity` (scheduler registry), `advance_work_order`, `activate_work_order`, `schedule_delivery`, `haul_load`, `refuel`, `get_machine_status`. Generated schemas include `hours`, `shiftHours`, `machineId`, `operatorId`, `litres`, `deliveryDay`, `bushels` (source-verified).

**Registration / availability.** Single registrations; scheduler tools (`tools/registry/scheduler.ts`), logistics tools (`tools/registry/logistics.ts:615+`), machinery tools (`tools/registry/machinery.ts`). Phase `M/A/E` for mutation tools.

**Handler.** `activateOperationWorkOrder` binds machine/operator (571-609); `refuel` (`tools/registry/machinery-logistics.ts:182-471`) validates `litres`, `source`, `grade`, computes a shared diesel quote, draws yard stock FIFO, schedules next-morning delivery, reports `fuelReserveL`/`usableL`. `schedule_delivery` (`tools/registry/logistics.ts:853-932`) books `ELEVATOR_DAILY_BU_CAP` per day with `nextAvailableDay`.

**Engine mutation.** `capacityResourcesForState` returns `crew = 1 + employed`, `machines`/`trucks` from the serviceable fleet (`engine/scheduler/capacity.ts:80-110`); `crewSlotsAfterReserves` (269-277) converts reserve-adjusted hours to slots. `runScheduler` advances each active order by `fieldHours` (587-620), re-checks qualification (513-547), gates hauls on truck slots (730-738), and posts fuel/wear via `postWorkOrderCosts` (1211-1254, 1548-1586). `updateWorkerDay` accrues `hoursWorked * wage` and `max(0, hours-8)*5` fatigue (`engine/labor.ts:81-102`); the night labor system derives `hoursWorked` as ~2h per bound order per non-night tick (`engine/labor-system.ts:634-648,734-740`). `elevatorQueueWaitHours` and `elevatorQueueThroughput` (`engine/elevator.ts:407-430`) price idle cost; `unifiedReceivingQueue` (`tools/registry/logistics.ts:395-400`) computes `queuedBu`. `fuelBurnAgainstReserve` (`engine/machinery.ts:912-932`) caps burn at `tank - 5 L`, sets `dry` when requested burn exceeds usable, and `createMachinerySystem` pauses the active order with `machine refuel — tank dry` plus a `FUEL_RESERVE_LOW` notice (`engine/machinery-system.ts:253-258,276-288,300`). `runNightDomainPasses` (`engine/labor-system.ts:583-622`) advances standing duties, performance and delegation; its result is persisted at 1069-1071.

**Persisted state + invariants.** `MachineState.fuelTankL` bounded by `fuelCapacityL` (`engine/state/invariants-foundation.ts:315-321`); `WorkOrderState.status`/`pausedReason`/`progressPct` (`engine/scheduler/work-orders.ts`); `scheduled` delivery items; `labour.workers[].fatigue`; all checked by `assertStateInvariants` each tick.

**Observation / alert.** `Observation.fuel` with `lowReserveCount` and `enablingTool: 'refuel'` (`engine/observe.ts:127-145,397`); `capacity` view (`engine/observe.ts:1300-1304`); `queuedWorkOrders` (179-181); queue wait/cost in elevator tools. Night `FUEL_RESERVE_LOW` notice is actionable.

**Ledger / NAV settlement.** Fuel/wear post per progressed order (`engine/scheduler/index.ts:1548-1586`); queue idle cost prices the settlement ticket (`tools/registry/logistics.ts:568,587,1065`); deferred queue returns `DELIVERY_DEFERRED` rather than cash (1067-1080); refuel posts `fuel_expense`/`inventory` or `fuel_expense`/`cash` (`tools/registry/machinery-logistics.ts:274-334,398-417`).

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Partial · Observable Pass · Settled Pass · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Queue wait, fuel reserve and fatigue are consequential; capacity is slot-based and multi-stop shift overflow is not bounded (LOG-008). Fuel stranding only applies once a machine has entered the `fuelTankL` regime.
