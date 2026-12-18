# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional.** Tank draw, reserve floor, yard/pump pricing and mid-job outage gating are wired; the 30 kph rating does not govern field throughput and one litre is expensed twice on tank machines. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (yard diesel 1,000 L at 120c/L in `L-001`, `fuel_tank` structure); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `refuel` registered once (order 73); work orders registered. |
| Reachable | PASS | Yard lot and pump source both reachable; the tractor carries a 70 L tank from the catalog. |
| Executed | PASS | `refuelToolEntry` draws FIFO diesel, schedules shortfall delivery, and the machinery tick draws the tank. |
| Effective | PARTIAL | Tank and reserve are effective; road speed is not field speed; fuel cost posts twice. |
| Observable and recoverable | PASS | `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `machine refuel — tank dry` pause; status publishes usable litres and low-reserve. |
| Settled and durable | PARTIAL | Litres and tool prices are integer/authoritative, but the `inventory` ledger account is credited twice per litre used (UT-H2). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `refuel` (`refuelToolEntry`, order 73, action `refuel`, phase `M/A/E`; schema keys `machineId`/`machine_id`, `litres`, `source` (`yard`/`pump`), `grade` (echoed for yard), plus generic ids). `schemaWithExtraArgs` is not used; the JSON fallback table carries the keys. |
| Registration and availability predicate | `refuelToolEntry` is spread into `machineryToolEntries`; exactly one registration; no `available()` predicate; phase `M/A/E`. |
| Handler | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry.invoke`. |
| Engine mutation | `refuelTank` caps at tank capacity; `consumeDiesel` draws yard lots FIFO; `scheduleFuelDelivery`/`orderYardFuel` schedule next-morning deliveries; `stampMachineFuelQuality` family stamps grade. `machineFuelBurnL` and `fuelBurnAgainstReserve` debit 7 L/h during work. |
| Scheduler/Night caller | `deliverDueFuel` at the morning phase inside the machinery system; the work-order tank draw inside `createMachinerySystem.run`; `postWorkOrderCosts` in `runScheduler`. |
| Persisted state and invariants | `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `coldStartRiskPct`; diesel `InventoryLotState` values and grades; `state.scheduled[]` `fuel_delivery` items with `inventoryLotId`. |
| Observation | Status `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `winterDiesel`, `coldStartRiskPct`; notices `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`; pause reason `machine refuel — tank dry` maps to enabling tool `refuel` in `observe-views.ts`. |
| Ledger/NAV settlement | Yard draw: `fuel_expense` debit / `inventory` credit at lot book value. Pump: `fuel_expense`/`cash`. Shortfall delivery: `prepaid_expenses`/`cash`, then `inventory`/`prepaid_expenses` on arrival. Work-order burn: `fuel` debit / `inventory` credit (UT-H2). |
| Exact source symbols | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#refuelTank`, `#FUEL_TANK_RESERVE_L` (5), `#YARD_TANK_CAPACITY_L` (2,000), `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (20), `#travelSpeedKphFor`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (1,000 L/5%, 500 L/2%), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (15), `#fuelDeliveryCostCents`; `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Published rates.** The utility tractor's catalog `fuel_l_per_hour` is 7 and `fuel_capacity_l` is 70; `fuelRateLPerHour` reads the catalog. Field work burns 7 L/h; a 40-acre 8-row planting pass at 5 ac/h (8 h) burns 56 L, within the 65 L usable tank.
- **Reserve.** `FUEL_TANK_RESERVE_L` is a burn floor and a reported reserve, not a refuel stop: refuel fills to capacity and the last 5 L stay unreachable. A burn the usable litres cannot cover is applied up to the floor, the order is paused and the low-reserve path points at `refuel`.
- **Yard price.** The yard draw is valued at the persisted lot book value (120c/L at opening), not at a caller price. A delivery shortfall is priced by `fuelDeliveryCostCents(shortfall, dieselQuoteCentsPerL)` with the 15c/L delivery fee and the 2%/5% bulk tiers at 500/1,000 L. The pump adds the 20c/L elevator premium and takes the grade from the caller (a fresh load with no lot behind it).
- **Diesel quote.** `dieselQuoteCentsPerL` = catalog diesel base (fallback 120) × active supply-shock multiplier, then macro coupling. Integer cents.
- **No caller price.** `refuel` reads no price argument; `grade` is a request label echoed as ignored on the yard path and settled from the drawn lots.
- **Speed.** The tractor's 30 kph catalog rating is read only by `travelSpeedKphFor` for attach/header switch trips (UT-M1); field throughput is implement-governed by `planOperationCapacity`/`planOperation`.
- **Double expense.** Drawing 50 L from the yard posts `fuel_expense` 6,000c / `inventory` 6,000c; burning those 50 L posts `fuel` (about 6,750c at 135c/L) / `inventory` again. The yard lots are reduced once (at refuel), so the `inventory` ledger is credited twice and two expense accounts carry the same litre (UT-H2).
- **Price floor divergence.** `fuelDeliveryCostCents` floors the per-litre base at 120c (`Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`), while `deliveredFuelPriceCentsPerL` uses the live quote directly, so a macro diesel quote below 120c prices the yard delivery and the burn differently (UT-L5).

## Findings

- UT-H2 (fuel expensed twice), UT-M1 (speed scope), UT-L5 (diesel price floor divergence) - see [findings-and-fixes.md](findings-and-fixes.md).
