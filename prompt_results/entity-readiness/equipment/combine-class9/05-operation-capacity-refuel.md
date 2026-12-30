# 05 — Operation, capacity, buffers and refuelling

## Scope

45 L/h burn from a 700 L tank, the 420 bu grain tank, `unload_grain`,
`refuel`, yard-tank reserve, diesel pricing, bulk delivery, elevator premium,
gates and integer quantity discipline.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Fuel burn | catalog `fuel_l_per_hour = 45`; `fuelRateLPerHour` reads catalog; `machineFuelBurnL` applies terrain/calibration/quality uplifts; 700 L catalog tank filled at acquisition | `catalog/data/equipment.json`, `engine/machinery-system.ts`, `engine/machinery.ts#machineFuelBurnL` | source-verified |
| Tank reserve | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` keeps the 5 L floor and marks `dry`; `machineCapabilityVerdict` returns `FUEL_EMPTY` when ≤5 L | `engine/machinery.ts#fuelBurnAgainstReserve`, `engine/scheduler/machine-capability.ts` | source-verified |
| Refuel | `refuel` validates integer litres; yard draws FIFO from inventory lots and schedules next-morning delivery for shortfall; pump adds `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`; `TANK_FULL`, `INSUFFICIENT_FUNDS`, `TANK_CAPACITY`, grade/contamination gates | `tools/registry/machinery-logistics.ts#refuelToolEntry` | source-verified |
| Yard tank | `YARD_TANK_CAPACITY_L = 2000`; `refuelTank` caps the machine tank; refund/shortfall delivery; `MAX` check on yard + incoming | same | source-verified |
| Diesel quote | `dieselQuoteCentsPerL` uses catalog diesel base (120¢ fallback), active supply shock multiplier and macro coupling | `engine/machinery.ts#dieselQuoteCentsPerL` | source-verified |
| Bulk delivery | `FUEL_BULK_DISCOUNT_TIERS` 500 L→2%, 1000 L→5%; delivery fee 15¢/L; `fuelDeliveryCostCents` prices `qty × (base + 15) × (1 − tier)` | `engine/fuel-pricing.ts` | source-verified |
| Grain tank full | capability returns `GRAIN_TANK_FULL`, `enablingTool: unload_grain`; scheduler pauses on the verdict | `engine/scheduler/machine-capability.ts` | source-verified |
| Unload tool | `unload_grain` is phase `M/A/E`; requires `structureId` (or bin aliases) with `capacityUnit === 'bu'`; checks `storageCapacityAvailable`; moves `min(requested, onboardBu)`; refuses full bin `TANK_CAPACITY` | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry` | source-verified |
| Integer discipline | `unload_grain` requires positive safe-integer bushels; `refuel` requires positive safe-integer litres; money is integer cents | same | source-verified |
| No caller price | `refuel` derives price from state/catalog; `unload_grain` takes no price | same | source-verified |
| **Tank readout** | `get_machinery_status` and observation omit `grainTankBu` / `grainTankCapacityBu` | `tools/registry/machinery.ts`, `engine/observe.ts` | source-verified (C9-07) |
| **Unload chain** | `grainTankBu` is clamped to 420 while the lot holds the full yield; a second unload after the tank reaches 0 returns `GRAIN_TANK_EMPTY`; leftover `grainTankRemainderOf` lots are stranded | `engine/crop-completion-harvest.ts`, `tools/registry/machinery-logistics.ts` | source-verified (C9-02) |
| Truck destination | `unload_grain` only accepts `StructureState.capacityUnit === 'bu'`; trucks are machines and `assignGrainCart` is advisory | same, `engine/harvest-logistics.ts` | source-verified (C9-08) |

## Findings

- **C9-02 (High):** leftover grain above the 420 bu tank cannot be unloaded.
- **C9-04 (High):** the tank does not bound a harvest pass.
- **C9-07 (Medium):** the tank is hidden from every readout.
- **C9-08 (Medium):** no truck destination for `unload_grain`.

## Status

- Fuel/refuel/pricing/gates and integer discipline: **source-verified**.
- Grain tank chain: **partially functional** (C9-02, C9-04, C9-07, C9-08).
- Runtime: not probed.
