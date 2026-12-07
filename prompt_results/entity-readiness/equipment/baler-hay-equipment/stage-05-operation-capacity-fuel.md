# Stage 5 — Operation, capacity, buffers and refuel

**Question:** Does the 1.5 m width govern acres/day, operator-hours and tractor diesel; is tractor fuel (120¢/L + 15¢ delivery, bulk discounts, 5 L reserve) charged with no phantom baler fuel; is travel/attach charged; and does a wet windrow queue without burning fuel?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — capacity is derived but a wet windrow still burns fuel/wear before refusal | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Capacity derived from width × speed × efficiency when `acres_per_hour` is null | `src/farmbench/tools/registry-work-orders.ts:860`, `planForZoneRequest`; `PUBLISHED_WORK_SPEED_KMH` `:373`; `src/farmbench/engine/physics.ts:98` | source-verified | Pass |
| Implement has no tank; tractor burns the diesel | `fuel_capacity_l: null` in catalog; `workOrderFuelBurnL` `src/farmbench/engine/machinery-system.ts:882` returns 0 for a tankless implement | source-verified | Pass |
| Diesel 120¢/L, delivery 15¢/L, bulk 2% @500 L / 5% @1000 L | `src/farmbench/engine/fuel-pricing.ts:15`, `:21`, `:23` | source-verified | Pass |
| 5 L reserve enforced before work | `FUEL_TANK_RESERVE_L` `src/farmbench/engine/machinery.ts:1298`; `fuelBurnAgainstReserve` `:1399` | source-verified | Pass |
| Tractor fuel drawn per progressed hour | `src/farmbench/engine/machinery-system.ts:400` fuel draw, `:414` `machineFuelBurnL` | source-verified | Pass |
| Attach 0.5 h and 8 kph travel charged | `ATTACH_SWITCH_HOURS` `machinery.ts:761`; `SWITCH_TRAVEL_KMH` `:766` | source-verified | Pass |
| Wet windrow refused only at settlement | `baleForage` `src/farmbench/engine/forage.ts:922`; requeue `src/farmbench/engine/scheduler/index.ts:2438` | source-verified | **Gap** |

## Trace

Order active → scheduler advances `advanceWorkOrder` using `order.areaRateAcH` → machinery Night pass iterates bound machines; for the tractor (`isPowerUnit`) `machineFuelBurnL(hours, fuelRate)` draws the tank → `fuelBurnAgainstReserve` pauses a dry order → baler implement gains wear but no tank → on completion `applyForageWorkOrderCompletion` refuses a wet windrow and the order is requeued.

## Specifics and gaps

- No phantom baler fuel: the baler row has no tank and no L/h, so `workOrderFuelBurnL` returns 0 for the implement.
- **BALER-04:** the moisture refusal happens after the pass has consumed tractor diesel and baler wear. A pre-flight moisture gate at order creation/activation (or a queued state before fuel) would satisfy the prompt's "queues the job without consuming fuel for nothing".
- Storage intake is capacity-gated for bales (`FORAGE_STORAGE_CAPACITY_KG` `src/farmbench/engine/forage-constants.ts:22`; `storageCapacityAvailable` `src/farmbench/engine/storage-logistics.ts:754`).
