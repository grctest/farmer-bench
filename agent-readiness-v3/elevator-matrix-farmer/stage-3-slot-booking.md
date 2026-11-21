# Stage 3 — Slot booking

## Intended behavior

`lat.md/marketing-channels#Marketing channels#Elevator and freight` says `ELEVATOR_DAILY_BU_CAP` and `elevatorQueueThroughput`/`elevatorQueueWaitHours` bound throughput and queue time. `src/farmbench/tools/registry/logistics.ts` advertises `schedule_delivery` (book receiving capacity) and `haul_load` (requires a same-day booking, reports queue).

## What works now

- `schedule_delivery` enforces a real 5,000 bu/day/destination cap and returns `SLOT_FULL` with `nextAvailableDay` on overbooking (`src/farmbench/tools/registry/logistics.ts:48-49,450-522`; probe: 5,000 bu booked, next request 100 bu → `SLOT_FULL`, `nextAvailableDay: 2`).
- `bookedDeliveryBu` sums `state.scheduled` delivery rows for a dest/day/year and drives both the booking cap and queue math (`logistics.ts:157-172`).
- `haul_load` checks the booking (`SLOT_REQUIRED` otherwise), charges freight, consumes matching booking rows, and returns `queueWaitHours`, `queueIdleCents`, `acceptedBu`, `deferredBu`, and a ranked list (`logistics.ts:318-443`; probe).
- `settle_elevator` recomputes queue from leftover bookings, returns `DELIVERY_DEFERRED` when throughput cannot accept the load, and posts `queueIdleCostCents` to `marketing`/`cash` when there is wait (`logistics.ts:588-616,837-857`; probe: leftover 4,900 bu booking on a 1,000 bu lot → 7.8 h wait, 35,100c idle charge, net 424,900c).

## What is broken or missing now

- **The haul work order is left `proposed`.** `haul_load` calls `createOperationWorkOrder` directly (`logistics.ts:376-387`) instead of `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1376-1406`), so the probe returned `status: 'proposed'`, `machineId: null`, `operatorId: null`. A day advance with no activation left the lot in place and `settle_elevator` returned `NOT_AT_ELEVATOR`. The tool description never names `activate_work_order` as a prerequisite.
- **CRITICAL: completing the haul crashes the run.** Once activated, the scheduler calls `applyHaulWorkOrder`, which appends `L-WO-001-ELEV` with `storageStructureId: 'elevator'` (`src/farmbench/engine/crop-haul.ts:61-76`) even though the canonical opening has no such structure. The next `assertStateInvariants` throws `inventory lot ... references missing storage elevator` (`src/farmbench/engine/state/invariants.ts:400-408`), reproduced on seed 1 after `activate_work_order` + day advance. This makes the only route to a settleable lot fatal.
- **Queue state split across two systems.** `get_elevator_slots` reads `state.competitors.elevatorSlots` (`foundation.ts:334-353`); the queue that actually charges idle cost is the farm's own leftover `state.scheduled` bookings (`logistics.ts:588-602`). An agent cannot see its own queue wait from the advertised elevator tool.
- **Queue cost is an overbooking artifact.** A booking consumed exactly by `haul_load` leaves `queuedBu = 0` at settlement, so the normal flow charges no idle cost; the cost only appears when the agent books more than it hauls. It is not driven by other farmers' use of the elevator.

## Exact fixes

1. In `applyHaulWorkOrder`, stop minting a lot with `storageStructureId: 'elevator'` when no matching structure exists. Either add a canonical `elevator` structure to the opening scenario (a receiving structure with `capacityUnit: 'bu'`), or introduce an explicit `atElevator: true` lot flag exempt from `assertStorageAssignments` and have `settle_elevator` check that flag. Add a dispatcher regression test: book → haul → activate → advance day → settle, asserting no throw.
2. Replace the `createOperationWorkOrder` call in `haul_load` (and `scheduleHaulBooking`) with `maybeActivateCropWorkOrder`, and add `enablingTool: 'activate_work_order'` to a `proposed`/`queued` result so a text-only agent can recover.
3. Create a single queue view used by both `get_elevator_slots` and settlement: surface `bookedDeliveryBu` per dest/day plus NPC arena slots in one `data` object, and price idle cost from that shared view.
4. Import the shared `ELEVATOR_HANDLING_CENTS_PER_BU` in `crop-haul.ts` from a leaf module rather than redeclaring it.
