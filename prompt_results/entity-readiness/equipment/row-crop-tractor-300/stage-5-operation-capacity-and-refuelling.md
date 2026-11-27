# Stage 5 — Operation, capacity, buffers and refuelling

This stage covers the 26 L/h × 500 L operation, the 2000 L yard tank with 5 L reserve, `dieselQuoteCentsPerL` pricing (120¢ + 15¢ delivery, 2%/5% bulk, +20¢ pump), integer litres/cents, and the mid-job dry-tank gate. Verdict: **partially functional** — fuel physics and pricing are source-live and caller-proof; the dry-tank alert lacks a dedicated enabling-tool branch (F07) and the v6 fuel readout is dead (F08).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| 500 L tank, 5 L unreachable reserve | catalog capacity; `FUEL_TANK_RESERVE_L`; `fuelBurnAgainstReserve` | `catalog/data/equipment.json:83`; `engine/machinery.ts:819,912-932` | source-verified | Effective | Pass |
| 26 L/h debit per active hour | `machineFuelBurnL` with catalog rate 26 | `engine/machinery-system.ts:192-203,379-398`; `engine/machinery.ts:971-995` | source-verified | Effective | Pass |
| 2000 L yard tank + next-morning delivery | `YARD_TANK_CAPACITY_L`, `orderYardFuel`, `scheduleFuelDelivery`, `deliverDueFuel` | `engine/machinery.ts:813`; `tools/registry/machinery-logistics.ts:613-666,530-610`; `engine/machinery-system.ts:536-612` | source-verified | Executed | Pass |
| 120¢/L + 15¢/L delivery; 2%@500, 5%@1000; +20¢ pump | constants and tier functions | `engine/fuel-pricing.ts:4-42`; `engine/machinery.ts:816,843-874`; `machinery-logistics.ts:261-263` | source-verified | Effective | Pass |
| Litres/cents integers, caller cannot set price | `Number.isSafeInteger(litres)`; price from catalog/shock/macro | `machinery-logistics.ts:194-197,217-225`; `input-schema-fallbacks.json` (no price key for refuel) | source-verified | Effective | Pass |
| Dry tank pauses work with refuel path | `dry` set → `pauseWorkOrder(...,'machine refuel — tank dry')`; `FUEL_RESERVE_LOW` notice | `engine/machinery-system.ts:253-258,276-288,923-952` | source-verified | Observable | **Partial — F07** |
| Tractor counted as real capacity | `capacityResourcesForState` from serviceable delivered fleet | `engine/scheduler/capacity.ts:80-110` | source-verified | Reachable | Pass |
| Observation of usable fuel | `get_machinery_status` usableFuelL/lowFuelReserve | `tools/registry/machinery.ts:260-275` | source-verified | Observable | Pass |
| v6 fuel view | reads nonexistent `fuelL`/`reserveL`, unwired | `engine/observe.ts:127-146` | source-verified | Observable | **Fail — F08 (dead)** |

## Full trace

**Public tool/action and exact schema.** `refuel` (machinery/refuel, `M/A/E`) closed keys `machineId`, `litres`, `source` (`yard|pump`), `grade` (`summer|winter`) — `tools/registry/machinery-logistics.ts:182-213`; `input-schema-fallbacks.json#refuel`. No `priceCents`-like key is accepted for this tool. `get_machinery_status` (phase `*`) is the fuel readout. `get_action_capacity`/`get_observation` expose capacity and notices.

**Registration/availability predicate.** `refuelToolEntry` imported once (`registry/machinery.ts:72-77,841`) and `layUpToolEntry`/`calibrateToolEntry` alongside it; no ownership predicate — the handler resolves the machine by id.

**Handler and engine mutation.** `refuel` derives one catalog/shock/macro quote via `dieselQuoteCentsPerL` (`:217-225`). Pump source debits `fuel_expense`/credits `cash` and fills the tank to capacity with `refuelTank` (`:261-335`). Yard source consumes FIFO diesel lots from inventory (`consumeDiesel`, `:669-702`), posts `fuel_expense`/`inventory` for the consumed book value, and schedules a prepaid next-morning delivery for any shortfall using `fuelDeliveryCostCents` with published bulk tiers (`:336-470,530-610`). A winter-grade request on a full tank swaps the load rather than failing (`winterSwap`, `:246-260`).

**Scheduler/Night caller.** `deliverDueFuel` receives `fuel_delivery` scheduled items on the morning they fall due, posting `inventory` debit / `prepaid_expenses` credit and creating the diesel lot (`engine/machinery-system.ts:536-612`). `createMachinerySystem` draws burn from the machine tank each working tick (`:192-203,253-258`), and `applyFuelReserveNotices`/`applyFuelColdNotice` add notices on the same tick (`:867-952`).

**Persisted state and invariants.** `MachineState.fuelTankL`, `fuelCapacityL`, `winterDiesel` (`state/land-state.ts:55-58`); inventory diesel lots and `scheduled` fuel deliveries carry lot ids and integer amounts. Invariant hub checks unique scheduled/inventory ids and non-negative machine/inventory quantities (`state/invariants.ts:789-844,854-980`); ledger cash equals finance cash (`:697-714`).

**Observation/alert.** `get_machinery_status` reports `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `setupHint` and `coldStartRiskPct` (`registry/machinery.ts:260-282`). `FUEL_RESERVE_LOW` notice text names refuel but lacks an `enablingTool` mapping and is truncation-prone (F07). The dead `v6ObservationViews` fuel block (F08) is not projected into `buildObservation`.

**Ledger/NAV settlement.** Pump: `fuel_expense` debit / `cash` credit. Yard: `fuel_expense` debit / `inventory` credit for book value consumed; delivery: `prepaid_expenses` debit / `cash` credit, then `inventory` debit / `prepaid_expenses` credit at arrival. Burn posts `fuel` debit / `inventory` credit at delivered price (`engine/machinery.ts:770-794`; `engine/scheduler/index.ts:1211-1246`). No caller-controlled price or fractional litres.

**Exact source symbols.** `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L#FUEL_DELIVERY_FEE_CENTS_PER_L#FUEL_BULK_DISCOUNT_TIERS#fuelDeliveryCostCents`; `engine/machinery.ts#dieselQuoteCentsPerL#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#fuelBurnAgainstReserve#machineFuelBurnL`; `tools/registry/machinery-logistics.ts#refuelToolEntry#scheduleFuelDelivery#consumeDiesel`; `engine/machinery-system.ts#deliverDueFuel#applyFuelReserveNotices`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** Fuel pricing, integer enforcement, yard logistics, reserve physics and dry-tank pausing are implemented and caller-proof. Alert reachability is weakened by F07 and the dead v6 view is F08.
