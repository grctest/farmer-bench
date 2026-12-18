# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional** (with a cost-basis defect recorded as TR-DIST-FUEL)
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 5.1 | 0.35 L/km from 300 L tank | `equipment.json#261, #274`; `catalogFuelStamp#153-173` fills `fuelTankL=300` at purchase | Pass | committed-artifact + source-verified |
| 5.2 | `refuel` draws 2,000 L yard tank with 5 L reserve | `machinery.ts#YARD_TANK_CAPACITY_L=2000#1394`, `#FUEL_TANK_RESERVE_L=5#1400`, `#refuelTank#613-643`; `machinery-logistics.ts#refuelToolEntry#796-1144` | Pass | source-verified |
| 5.3 | `dieselQuoteCentsPerL` quotes catalog diesel base; `deliveredFuelPriceCentsPerL` adds 15¢/L and 2%/5% bulk tiers | `machinery.ts#dieselQuoteCentsPerL#1424-1455`, `#deliveredFuelPriceCentsPerL#1378-1389`; `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#FUEL_DELIVERY_FEE_CENTS_PER_L=15`; `#DIESEL_PRICE_CENTS_PER_L=120` fallback | Pass | source-verified |
| 5.4 | Elevator pump adds 20¢/L | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20#1397`; `machinery-logistics.ts#918-948` pump price = diesel + premium | Pass | source-verified |
| 5.5 | Queue wait is a real time cost with actionable path | `logistics.ts#receivingCapacityBu#133`, `#unifiedReceivingQueue#547-570`, `#queueWaitHours#1105`, `SLOT_FULL` with next day `#1367`, `OUT_OF_HOURS#1316` | Pass (time only; idle cents unposted — TR-QUEUE-IDLE) | source-verified |
| 5.6 | Fuel-outage gates the route with actionable `refuel` | `machinery.ts#fuelBurnAgainstReserve#1493-1513` (`dry`), `FUEL_RESERVE_LOW` notice `machinery-system.ts#2311-2336`; `machinery-system.ts#588-600` pauses order with 'machine refuel — tank dry' | Pass | source-verified |
| 5.7 | Litres, km and cents integers; no caller-controlled price | `refuel` `Number.isSafeInteger(litres)#809`; `dieselQuoteCentsPerL` reads catalog/state only; caller `grade` echoed in `ignoredArgs#835-836`; `queueIdleCents`/`freightCents` engine-derived | Pass | source-verified |
| 5.8 | Haul fuel/freight use full round-trip distance | `roadHaulBurnL#819-826` uses one-way `chargedRoadKm`; `task-assignments.ts#HAUL_DISTANCE_KM` documented one-way (`#276-290`); `logistics.ts#1090` `freightCostCents(distanceKm, truckLoads)` | **Fail** — TR-DIST-FUEL | source-verified |

## Complete trace

- **Public tool / action + schema.** `refuel` (`machinery`, `refuel`, `M/A/E`, generated closed schema: `machineId`, integer `litres`, `source: yard|pump`, optional `grade` label); `haul_load` (`logistics`, `haul_load`, `M/A/E`); `schedule_delivery` (`logistics`, `schedule_delivery`, `M/A/E`); `get_machinery_status` (`machinery`, `status`, `*`).
- **Registration and availability.** `refuelToolEntry` single-registered (order 73); `refuel` available in `M/A/E`; yard path requires physical diesel lots with a persisted grade (`ungraded` refusal `#1029-1044`), pump path requires cash; `schedule_delivery` requires catalog receiving slots.
- **Handler.** `refuel#805-1144`: validates litres/source/grade label, quotes diesel (`#845-853`), pump branch posts fuel expense/cash (`#918-948`), yard branch consumes FIFO lots (`#1025-1043`), stamps `fuelTankL`/`winterDiesel` (`#1053-1078`), schedules next-morning delivery for shortfall (`#1106-1125`). `haul_load` computes `queueIdleCents` and `queueWaitHours` (`#1102-1106`) and freight (`#1090`) before the haul work order.
- **Engine mutation.** `refuelTank` clamps to capacity; `fuelBurnAgainstReserve` debits burn only above the 5 L floor and sets `dry` when insufficient; yard diesel lots consumed; winter grade clears `coldStartRiskPct` (`#958, #1070`).
- **Scheduler / Night caller.** `roadHaulBurnL` is used by the machinery tick (`machinery-system.ts#395-408`) and by `workOrderFuelBurnL#873-923`; `chargedDistanceKm` is accumulated on progress (`#603-618`); Night publishes fuel-reserve notices (`#667-668`, `#2311-2336`).
- **Persisted state and invariants.** `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `coldStartRiskPct`, `state.inventory` diesel lots with grade, scheduled fuel deliveries, ledger entries; post-invoke/post-tick invariant checks.
- **Observation / alert.** `get_machinery_status#727-759` publishes `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `fuelReserveL`, `winterDiesel`, `coldStartRiskPct`, `freezing`; `FUEL_RESERVE_LOW` alert enables `refuel`; `haul_load` data publishes `distanceKm`, `freightCents`, `queueWaitHours`, `queueIdleCents`, `queuedBu`, `acceptedBu`, `deferredBu`.
- **Ledger / NAV settlement.** Pump: `fuel_expense` debit / `cash` credit (`#932-948`). Yard: `fuel_expense` debit / `inventory` credit for consumed book value (`#1079-1097`) plus priced shortfall delivery (`scheduleFuelDelivery#1118-1125`). Freight: `marketing` debit / `cash` credit (`logistics.ts#1230-1245`). **Idle cents are disclosed but never posted** (TR-QUEUE-IDLE).
- **Exact source symbols.** `catalog/data/equipment.json#261, #274`; `engine/machinery.ts#1394, #1397, #1400, #1378-1389, #1424-1455, #1493-1513, #1552-1583`; `engine/machinery-system.ts#385-420, #792-838, #873-923, #2311-2336`; `engine/fuel-pricing.ts`; `tools/registry/machinery-logistics.ts#796-1144`; `tools/registry/logistics.ts#1090-1291, #1297-1397`; `engine/task-assignments.ts#276-290`.
- **Evidence class.** source-verified; catalog constants committed-artifact.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (tank/price/reserve all real) · Observable ✓ · Settled ✓ (except idle) · Repeatable ✓. Economics are understated because one-way distance is charged per load (TR-DIST-FUEL) and idle is unposted (TR-QUEUE-IDLE).

Back to the [pack index](README.md).
