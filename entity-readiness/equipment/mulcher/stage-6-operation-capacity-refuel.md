# Stage 6 — Operation, capacity, buffers and refuel

There is no seed/grain buffer on a mulcher; diesel is the consumable. The price
stack is live, but the capacity figure is caller-controlled and the empty-tank
guard does not apply to an unrefuelled mulcher.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| 120¢/L base + 15¢ delivery | `engine/fuel-pricing.ts# DIESEL_PRICE_CENTS_PER_L/#FUEL_DELIVERY_FEE_CENTS_PER_L` (10,12) | source-verified | Effective |
| 2% at 500 L, 5% at 1,000 L bulk tiers | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (4-8), `fuelBulkDiscountRate` (15-...) | source-verified | Effective |
| 5 L reserve floor | `machinery.ts#FUEL_TANK_RESERVE_L` (819), `fuelBurnAgainstReserve` (912-932) | source-verified | Effective |
| Burn and dry pause are live only when `fuelTankL !== undefined` | `machinery-system.ts:192-203,253-258,276-289` | source-verified | Effective — **MUL-005** |
| Scheduler still posts fuel at 12 L/h with no tank check | `machinery-system.ts#workOrderFuelBurnL` (432-455), `fuelRateLPerHour` (379-398), `scheduler/index.ts:1566-1585` | source-verified | Effective — **MUL-005** |
| Mulcher catalog has null on-board fuel rate/capacity | `catalog/data/equipment.json:499,501,513` | committed-artifact | Reachable |
| `refuel` can put a mulcher into the tank regime (100 L default) | `machinery-logistics.ts#refuelToolEntry` (182-...), `catalogFuelCapacity` (506-528), `defaultFuelCapacityL` (machinery.ts:953-968) | source-verified | Reachable |
| Partial fields stop at a stored boundary | `work-orders.ts#advanceWorkOrder`, coverage masks (work-orders.ts:847-863) | source-verified | Executed |
| Rate factor/condition/weather drive engine-hour accrual | `scheduler/index.ts:594-602`; `applyMachineWear` (machinery.ts:175-198) | source-verified | Effective |
| 8 ac/h / 4.6 m not derived from catalog; caller supplies width/speed | `tools/registry-work-orders.ts:316-320` | source-verified | Effective — **MUL-003** |

## Full trace

- **Public tool/action + exact schema.** `refuel` (`action: refuel`, phase
  `M/A/E`, closed schema keys `machineId`, `litres`, `source`, `grade`);
  `start_work_order` admits `implementWidthM`/`speedKmh`; `get_machinery_status`
  reports `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `setupHint`.
- **Registration / availability predicate.** Both tools are in
  `machineryToolEntries` once (`machinery.ts:841,1506`), registry name index
  enforces uniqueness (`registry.ts:432-441`); phase `M/A/E`.
- **Handler.** `refuelToolEntry.invoke` quotes diesel through the shared
  `dieselQuoteCentsPerL` (217-225), enforces integer litres, source/grade
  validation, and tank capacity (240-260). `orderYardFuel` schedules
  next-morning delivery when the yard tank is short.
- **Engine mutation.** `refuel` stamps `fuelTankL`, `fuelCapacityL`,
  `winterDiesel` (291-304, 377-395). `workOrderFuelBurnL` computes burn from
  `hours × rate × (1+calibration+terrain uplift)`; the Night pass draws against
  the reserve and pauses dry orders.
- **Scheduler / Night caller.** `runScheduler` posts fuel cost per progressed
  order (`scheduler/index.ts:1579-1585`); `createMachinerySystem#run` draws the
  tank and pauses on dry (`machinery-system.ts:253-289`). Both are live callers.
- **Persisted state + invariants.** `MachineState.fuelTankL`, `fuelCapacityL`,
  `winterDiesel`; inventory diesel lots and `fuel_delivery` scheduled items;
  `assertStateInvariants` checks non-negative integer money and inventory.
- **Observation / alert.** `FUEL_RESERVE_LOW` (`machinery-system.ts#applyFuelReserveNotices`,
  923-952), `FUEL_GELLING_RISK` (867-917), `lowFuelReserveObservation`
  (`machinery.ts:889-905`), and the `get_machinery_status.setupHint` tells an
  agent to refuel before winter work.
- **Ledger / NAV settlement.** Yard source consumes inventory value and posts
  `prepaid_expenses`/`inventory` (`machinery-system.ts:567-584`); pump source
  posts `fuel_expense`/`cash` (`machinery-logistics.ts:274-290`).
- **Exact symbols:** `machineFuelBurnL`, `fuelBurnAgainstReserve`,
  `lowFuelReserveObservation`, `fuelCapacityFor`, `refuelToolEntry`,
  `workOrderFuelBurnL`, `fuelRateLPerHour`, `fuelBulkDiscountRate`,
  `FUEL_TANK_RESERVE_L`.
- **Evidence class:** source-verified; catalog nulls are committed-artifact.

## Gate results

Exposed PASS · Reachable PARTIAL (mulcher must be explicitly refuelled to enter
the fuel regime) · Executed PASS for posted burn · Effective **FAIL for dry guard**
(MUL-005) · Observable PASS · Settled PASS · Repeatable PARTIAL.

**Stage verdict: partially functional.** Findings MUL-003, MUL-005, MUL-007
(attach hours) and MUL-012 (helper naming drift, Low).
