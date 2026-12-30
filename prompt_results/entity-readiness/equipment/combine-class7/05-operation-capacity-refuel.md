# 05 — Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional (source-verified).** The 32 L/h burn,
500 L tank, 350 bu grain tank, yard-tank refuel, diesel quote ladder,
delivery fee, bulk tiers and the tank-full/fuel-dry gates are all real; the
grain tank level is not observable before a refusal (CC7-03).

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Burn / tank | 32 L/h, 500 L capacity; `machineFuelBurnL` adds terrain/calibration/quality uplifts; `fuelBurnAgainstReserve` holds a 5 L floor | `equipment.json`; `engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L` | source-verified |
| Grain tank capacity | 350 bu; `GRAIN_TANK_FULL` when `grainTankBu >= grainTankCapacityBu` at activation; `enablingTool: unload_grain` | `engine/scheduler/machine-capability.ts` | source-verified |
| Fuel-empty gate | `FUEL_EMPTY` when `fuelTankL <= FUEL_TANK_RESERVE_L`, `enablingTool: refuel`; running dry pauses the order with reason `machine refuel — tank dry` | `engine/scheduler/machine-capability.ts`; `engine/machinery-system.ts` | source-verified |
| Yard tank | `YARD_TANK_CAPACITY_L = 2000`; `refuel` draws FIFO from persisted diesel lots, schedules next-morning delivery for the shortfall, refuses when full or over horizon | `engine/machinery.ts#YARD_TANK_CAPACITY_L`; `tools/registry/machinery-logistics.ts` `refuel` | source-verified |
| Diesel quote | `dieselQuoteCentsPerL` uses catalog diesel base (fallback `DIESEL_PRICE_CENTS_PER_L = 120`), active supply-shock multiplier, `macroAdjustedUnitPriceCents` | `engine/machinery.ts#dieselQuoteCentsPerL`; `engine/fuel-pricing.ts` | source-verified |
| Delivery cost | `+15¢/L` delivery (`FUEL_DELIVERY_FEE_CENTS_PER_L`), bulk 2% ≥500 L, 5% ≥1000 L, no stacking | `engine/fuel-pricing.ts#fuelDeliveryCostCents`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` | source-verified |
| Elevator pump | `+20¢/L` (`ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`) | `engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`; `refuel` pump branch | source-verified |
| Caller prices | `refuel` ignores caller `grade` for yard draws (echoes `ignoredArgs`); pump uses engine quote; no caller cents accepted | `tools/registry/machinery-logistics.ts` `refuel` | source-verified |
| Integer quantities | litres is a safe integer ≥1; bushels validated as positive safe integer in `unload_grain` | both handlers | source-verified |
| Observability gap | `get_machinery_status` publishes fuel/usable/reserve but not `grainTankBu`/`grainTankCapacityBu` (`catalogResaleAnchorCents` yes) | `tools/registry/machinery.ts` `get_machinery_status` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `refuel`, `unload_grain`, `get_machinery_status`, `activate_work_order` |
| Registration | `tools/registry/machinery-logistics.ts#refuelToolEntry` (order 73), `#unloadGrainToolEntry` (order 71.5), `machineryToolEntries` |
| Schema | `refuel` keys `machineId`, `litres`, `source`, `grade` present; `unload_grain` keys `machineId`, `binId`, `bushels` present (alias `structureId` not exported — CC7-04) |
| Handler | `refuel` drains inventory lots or posts pump purchase, posts ledger `fuel_expense`/`inventory` or `cash`; `unload_grain` splits onboard lot, stamps `storageStructureId`, lowers `grainTankBu` |
| Engine mutation | `machine.fuelTankL`, `winterDiesel`, `grainTankBu`; inventory lot `storageStructureId`, `grainTankRemainderOf` |
| Scheduler / Night | scheduler activation gate; Night pass applies fuel burn, pauses dry orders, low-reserve notice |
| Persisted state | `fuelTankL`, `fuelCapacityL`, `grainTankBu`, `grainTankCapacityBu`, diesel inventory lots (`fuelGrade`, `fuelContaminationPct`) |
| Observation | `get_machinery_status` fuel block; alerts `FUEL_RESERVE_LOW`; notices `MACHINE_REFUEL…`, `GRAIN_TANK_UNLOADED`; refusal data names enabling tool |
| Ledger / NAV | refuel posts `fuel_expense` debit + `inventory` credit (yard) or `cash` credit (pump); delivery schedules a cash payable; NAV carries diesel inventory |
| Invariants | `invariants-foundation.ts` bounds fuel ≤ capacity and `grainTankBu ≤ grainTankCapacityBu` |

## Findings touched

- **CC7-03 (Medium)** — tank level hidden from status.
- **CC7-04 (Low)** — `structureId` alias absent from exported `unload_grain` schema.

## Runtime

Not probed.

