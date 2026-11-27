# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional.** Yard-tank refuel, the published 120¢/L + 15¢/L + 2%/5% bulk pricing, elevator +20¢/L, integer litres/cents and the 5 L reserve are all live and state-derived. The pivot's fuel regime is caller-created (catalog `fuel_capacity_l: null`, `fuel_l_per_hour: null`), so without an explicit `refuel` no pump burn or cold exposure applies [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `dieselQuoteCentsPerL` 120¢/L base + delivery/bulk/elevator | source-verified | `engine/machinery.ts#dieselQuoteCentsPerL:843-874` (catalog base or `DIESEL_PRICE_CENTS_PER_L=120`); `engine/fuel-pricing.ts:4-38` (15¢/L delivery, 2%@500, 5%@1000); `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20` (`machinery.ts:816`) | Pass |
| 2,000 L yard tank, 5 L reserve | source-verified | `machinery.ts#YARD_TANK_CAPACITY_L:813`, `#FUEL_TANK_RESERVE_L:819`; `tools/registry/machinery-logistics.ts:338-357,622-635` | Pass |
| Depleted buffer gates the pass with actionable refuel path | source-verified | `fuelBurnAgainstReserve:912-932` sets `dry`; `machinery-system.ts:276-288` pauses order with reason `machine refuel — tank dry`; `observe-alerts.ts:585,589` | Pass |
| Litres and cents integers, no caller price | source-verified | `refuel` validates `Number.isSafeInteger(litres)` (`machinery-logistics.ts:194-197`); price via `dieselQuoteCentsPerL` context/state (`:217-225`) | Pass |
| Pivot pump burns fuel against its tank | source-verified | Catalog `fuel_capacity_l:null`, `fuel_l_per_hour:null` (`equipment.json:447-448`); `refuel` falls back to `defaultFuelCapacityL()=100` (`machinery-logistics.ts:240-243`, `machinery.ts#defaultFuelCapacityL:953-968`); burn fallback 12 L/h (`machinery-system.ts#fuelRateLPerHour:392-394`) | **Partial (IP-07)** |
| `refuelToolEntry` exposed once with complete schema | source-verified | `refuelToolEntry` (`machinery-logistics.ts:182-185`) appended once at `registry/machinery.ts:1506`; schema `#tools.refuel` admits `litres`, `source`, `grade`, `machineId` | Pass |

## Full trace

- **Public tool/action + schema.** `refuel` (`machinery`, `refuel`, `M/A/E`, order 73, `tools/registry/machinery-logistics.ts:182-191`); provider schema `input-schema-fallbacks.json#tools.refuel` lists `litres`, `source`, `grade`, `machineId`/`machine_id` and aliases from `COMMON_TOOL_ARG_KEYS`. `orderYardFuel` path is the same tool with empty `machineId` (`:226-229`).
- **Registration/availability.** `refuelToolEntry` imported and spread once (`registry/machinery.ts:72-76,1506`); no duplicate name by `TOOL_BY_NAME` assertion (`registry.ts:432-441`).
- **Handler.** Source/grade validation (`:198-213`), shared quote (`:214-225`), yard restock (`:226-229`), capacity/`TANK_FULL`/winter swap (`:240-260`), pump branch posts `fuel_expense`/`cash` (`:261-304`), yard branch consumes FIFO lots and schedules next-morning delivery for shortfall (`:336-469`).
- **Engine mutation.** `machine.fuelTankL`, `machine.winterDiesel`, `machine.fuelCapacityL`, `inventory` diesel lots, `scheduled` `fuel_delivery` items, ledger entries.
- **Scheduler/Night caller.** Night `deliverDueFuel` (`machinery-system.ts:536-...`) materialises due deliveries; wear/fuel burn pass (`:192-203,253-258`); scheduler posts work-order fuel cost (`scheduler/index.ts:1566-1585`).
- **Persisted state + invariants.** `MachineState.fuelTankL/fuelCapacityL/winterDiesel` (`land-state.ts:56-58`); `invariants.ts:896-903` non-negative money; water-date/irrigation invariants unaffected.
- **Observation/alert.** `lowFuelReserveObservation` and `FUEL_RESERVE_LOW_ALERT_CODE` (`machinery.ts#lowFuelReserveObservation:889-905`); `setupHint` in `get_machinery_status` (`:272-275`); `lowReserve`/`usableFuelL` readouts (`:265-271`).
- **Ledger/NAV settlement.** Pump: `fuel_expense` debit / `cash` credit (`:274-290`). Yard: consumed book value `fuel_expense` debit / `inventory` credit (`:398-416`); delivery cost via `fuelDeliveryCostCents` (`:358,636`).
- **Exact source symbols.** `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS#fuelBulkDiscountRate#fuelDeliveryCostCents#DIESEL_PRICE_CENTS_PER_L#FUEL_DELIVERY_FEE_CENTS_PER_L`; `engine/machinery.ts#dieselQuoteCentsPerL#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#fuelBurnAgainstReserve#defaultFuelCapacityL`; `tools/registry/machinery-logistics.ts#refuelToolEntry#orderYardFuel#consumeDiesel`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Partial (conditional regime) · Observable Pass · Settled Pass · Repeatable Pass.

## Finding links

`IP-07`, `IP-05`, `IP-02`. All **source-verified**.
