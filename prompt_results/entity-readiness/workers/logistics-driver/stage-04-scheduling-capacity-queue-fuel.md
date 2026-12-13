# Stage 4 - Scheduling, capacity, queue wait and fuel

Stage verdict: **Partially functional**.

Driver hours are budgeted and bounded, fatigue accrues, the 5 L fuel reserve is a real physical
constraint, and night recovery persists. Queue wait, however, is not driver time.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Capacity | [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] (362-427): crew = 1 + employed, truck slots from the serviceable grain-truck fleet, truck-only capacity for haul orders (`isTruckOperation`). |
| Daily band | `workerWithinDailyShiftCap` (labor.ts:498-533) reads the absolute-day seam; the scheduler charges each progressed order to that seam (scheduler/index.ts:1537-1545) so a multi-stop day accumulates. Activation reserves one phase tick (registry-work-order-activation.ts:347-364). |
| Fatigue | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); Night premium once per whole day via `dailyLaborCycle` (labor-system.ts:172-205). |
| Night recovery | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (labor.ts:355-365) in the Night pass (labor-system.ts:1145-1186). |
| Queue pricing | `elevatorQueueThroughput`/`elevatorQueueWaitHours`/`queueIdleCostCents` (elevator.ts:110-200, 563-616); posted only in the spot-sale path (markets-tool-sell-spot.ts:823-840); computed but not posted in the haul action (registry/logistics.ts:1113-1116, 1288). |
| Fuel reserve | `FUEL_TANK_RESERVE_L = 5` (machinery.ts:1461); [[src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve]] (1555-1580) never draws below the floor and marks `dry`; the machinery system pauses the order on a dry tank (machinery-system.ts:420-430). |

## Findings

- **LOG-03 (Medium)** - queue wait is never charged as time to the driver or the shift cap; the
  idle fee is returned but not posted on the haul path, and `elevatorQueueWaitMinutes`
  (storage-logistics.ts:766) has no production caller.
- Confirmations: the truck slot is not a phantom (empty fleet -> 0 slots); a dry tank stalls the
  order instead of going negative; the Night seam clears at the day boundary.
