# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel`, `haul_load`, `schedule_delivery`, `get_elevator_matrix`, `get_action_capacity` single registry entries. |
| Reachable | PASS | Yard tank, cash and delivery slot gates admit a correct refuel/haul. |
| Executed | PASS | Yard FIFO draw + ledger + delivery booking consumption all route to real handlers. |
| Effective | PARTIAL | Tank, book and capacity change; but owner hauls pay freight *and* fuel, and queue idle is disclosed but not posted at haul time. |
| Observable and recoverable | PASS | Matrix shows per-buyer remaining capacity, queue wait and idle cost; failures return `SLOT_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`. |
| Settled and durable | PASS | Ledger cash recomputed from `accountBalanceCents`; post-invoke invariants run. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, phase M/A/E, accepts `machineId`, `litres`, `source ∈ {yard,pump}`, optional `grade`), `haul_load`/`schedule_delivery`/`settle_elevator`/`get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, 797–1293).
- **Registration/availability.** All admitted via `providerVisibleTools` (`src/farmbench/tools/registry.ts`, 968–970); `installRegisteredToolNames` validates enabling-tool hints (973–975).
- **Handler — refuel.** `machinery-logistics.ts#refuel.invoke` (805–1163): validates litres/source/grade (806–836), single shared `dieselQuoteCentsPerL` (845–853), yard restock when no machineId (854–864), resolves machine and capacity (865–916), pump branch with 20¢/L premium (918–990), yard FIFO branch (991–1162) with `yardDieselLitres`/`consumeDiesel`/`pendingFuelLitres`, capacity guard (998–1012), delivery on shortfall (1106–1126).
- **Handler — logistics.** `logistics.ts#haul_load.invoke` (946–1293): freight from `freightCostCents(distanceKm, truckLoads)` (1088–1090), `unifiedReceivingQueue` idle/wait (1102–1106), `haulLoadGate` (1127–1133), work order + booking consumption (1134–1168), activation (1182–1229), freight ledger (1230–1246). `schedule_delivery.invoke` (1298–1400) enforces per-destination capacity (1346–1379).
- **Engine mutation.** `src/farmbench/engine/machinery.ts#refuelTank` (613–643) caps fill; `#fuelBurnAgainstReserve` (1493–1513) preserves the 5 L floor; `#dieselQuoteCentsPerL` (1424–1455) uses catalog base with 120¢/L fallback, supply shocks and macro coupling; `#deliveredFuelPriceCentsPerL` (1378–1389) adds 15¢/L and the bulk tier; `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20` (1397), `YARD_TANK_CAPACITY_L = 2000` (1394), `FUEL_TANK_RESERVE_L = 5` (1400). Bulk tiers from `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (2% @500 L, 5% @1000 L).
- **Scheduler/Night caller.** `refuel` is handler-driven; nightly fuel events (`applyYardTankLeak`, `applyFuelColdNotice`, `applyFuelReserveNotices`) run in `createMachinerySystem` (`machinery-system.ts`, 667–681). Delivery arrivals processed at Night (686–688).
- **Persisted state/invariants.** Yard diesel lots in `state.inventory`, `fuelTankL`/`winterDiesel`/`calibrationDays` on `MachineState`, `scheduled[]` delivery bookings; invariants bound machine money and check scheduled references.
- **Observation/alert.** `get_elevator_matrix` (logistics.ts 797–930) publishes `remainingCapacityBu` per buyer, `queueWaitHours`, `queueIdleCostCents`, `queuedBu`, accepted/deferred bushels; `lowFuelReserveObservation` alert `FUEL_RESERVE_LOW` (`machinery.ts#lowFuelReserveObservation`, 1470–1486).
- **Ledger/NAV settlement.** Pump refuel posts `fuel_expense/cash` (machinery-logistics.ts 932–948); yard draw posts `fuel_expense/inventory` (1079–1098); freight posts `marketing/cash` (logistics.ts 1230–1246); queue idle posts `marketing/cash` only at `settle_elevator` (1964–1985).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#refuelTank`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`; `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu`, `#remainingReceivingBu`, `#elevatorQueueCost`.

## Entity-specific checks

- **Two concurrent refuels:** both draw from the same 2,000 L yard tank via `consumeDiesel(state.inventory, fromYard)`; the second call sees the reduced inventory, so it cannot overdraft. A shortfall is converted into a next-morning delivery bounded by `deliveryOutsideHorizon`.
- **Shared elevator queue is per-buyer, not one band:** `BUYER_RECEIVING_CAPACITY_BU` (logistics.ts 120–126, built from the grain-handling catalog receiving bands) gives each canonical destination its own `capacity_bu_per_day`; `remainingReceivingBu` (151–166) is displayed per destination. A second truck routed to a *different* receiver with free capacity is genuinely independent of the first — the prior "one shared queue" framing is not what current source does (see verification.md, Resolved since prior audit).
- **Same-destination cap is real:** `schedule_delivery` checks `already + npcBooked + bushels > capacityBu` (1349), returning `SLOT_FULL` with `nextAvailableDay`; a 25-short-ton load is ~893 bu (`truckCapacityBu`), so two loads (~1,786 bu) fit inside a 5,000 bu/day band but a third may not.
- **Queue wait is a time cost:** `queueWaitHours`/`queueIdleCents` are computed from farm + NPC bookings (`unifiedReceivingQueue`, 548–573) and returned by `haul_load` (1279–1280) and `get_elevator_matrix`.
- **TR2-OWNER-FREIGHT-FUEL (Medium):** `haul_load` posts contractor freight for *every* work order (1230–1246), while `machinery-system.ts#roadHaulBurnL` also burns the owner's diesel; an owner-operated second truck pays both for the same haul.
- **TR2-QUEUE-IDLE-UNPOSTED (Medium):** `queueIdleCents` is disclosed by `haul_load` but not posted there; `applyHaulWorkOrder` (`crop-haul.ts`, 463–700) posts only the handling fee. Grain routed to a bin/dryer never pays idle cost.

## Findings

- **TR2-OWNER-FREIGHT-FUEL (Medium)** — freight and own diesel both charged on an owner haul.
- **TR2-QUEUE-IDLE-UNPOSTED (Medium)** — queue idle disclosed but not posted on non-sale paths.

Back to the [pack index](README.md).
