# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional.** Diesel pricing, bulk tiers, reserve math and work-order fuel posting are real, and `construct` work rates use the catalog's 5 L/h. The mixer itself is a tractor-mounted implement with `fuel_capacity_l: null`, so it never enters the on-board fuel regime; no feed-buffer check exists for mixing (TM-05, TM-09).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Rated 5 L/h | `fuel_l_per_hour: 5` on the row; `fuelRateLPerHour` reads the catalog value | `src/farmbench/catalog/data/equipment.json:810`, `src/farmbench/engine/machinery-system.ts:379-398` | source-verified |
| Diesel 120¢/L + 15¢/L delivery, 2%/5% bulk | `DIESEL_PRICE_CENTS_PER_L=120`, fee 15, tiers 1,000→5%, 500→2% | `src/farmbench/engine/fuel-pricing.ts:3-42`, `src/farmbench/engine/machinery.ts:796-808` | source-verified |
| 5 L reserve blocks empty tank | `FUEL_TANK_RESERVE_L=5`; `fuelBurnAgainstReserve` clamps burn above reserve and flags dry | `src/farmbench/engine/machinery.ts:819,907-932` | source-verified |
| Refuel posts cash once | `refuel` tool reads `dieselQuoteCentsPerL`, posts fuel/cash, fills tank | `src/farmbench/tools/registry/machinery-logistics.ts:181-294` | source-verified |
| Mixer has no tank | `fuel_capacity_l: null`; `fuelCapacityFor` returns null; `machine.fuelTankL` stays undefined | `src/farmbench/catalog/data/equipment.json:822`, `src/farmbench/engine/machinery-system.ts:407-413` | source-verified (defect TM-05) |
| Work-order fuel charged | `postWorkOrderCosts` debits `fuel` at `deliveredFuelPriceCentsPerL` | `src/farmbench/engine/scheduler/index.ts:1212-1259` | source-verified |
| Feed buffers | `storageCapacityAvailable` is grain-bin only; no feed-component buffer check in `mix_tmr` | `src/farmbench/engine/storage-logistics.ts:228-234`, `src/farmbench/tools/registry/inputs.ts:515-550` | source-verified (defect TM-05) |
| Attach 0.5 h, travel 8 kph | `ATTACH_SWITCH_HOURS=0.5`, `SWITCH_TRAVEL_KMH=8`, used by `checkMachineConfigure` | `src/farmbench/engine/machinery.ts:431-436,514-523` | source-verified |
| Capacity slot | `capacityResourcesForState` counts every serviceable machine, operation-agnostic | `src/farmbench/engine/scheduler/capacity.ts:80-107` | source-verified (defect TM-09) |

## Full trace

- **Public tool / action + exact schema.** `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:185-190`) accepts `machineId`, `litres`, `source`, `grade`; all four are in its fallback key set (`src/farmbench/tools/input-schema-fallbacks.json`). `start_work_order`/`activate_work_order` carry `fieldId`, `machineId`, `operatorId`, `trafficOverride`.
- **Registration / availability predicate.** `refuelToolEntry` is appended once (`src/farmbench/tools/registry/machinery.ts:841`); machinery domain is dry-run wrapped (`src/farmbench/tools/registry.ts:384-392`).
- **Handler.** `refuel` computes `dieselQuoteCentsPerL` from the catalog diesel row, supply shocks and macro coupling (`src/farmbench/engine/machinery.ts:843-874`), then posts a balanced entry and writes `fuelTankL`, `fuelCapacityL`, `winterDiesel`. `mix_tmr` checks component lots directly without capacity or fuel.
- **Engine mutation.** Work orders burn `machineFuelBurnL(hours, 5, uplift)` and `postWorkOrderCosts` charges the delivered price including 15¢/L and bulk tier (`src/farmbench/engine/machinery-system.ts:432-455`, `src/farmbench/engine/scheduler/index.ts:1212-1259`). Because the mixer's capacity is null, the `machine.fuelTankL !== undefined` branch in `createMachinerySystem` is skipped (`machinery-system.ts:192-203,253-258`), so no reserve/dry enforcement applies to it.
- **Scheduler / Night caller.** `deliverDueFuel`, `applyFuelColdNotice`, `applyFuelReserveNotices` run in the machinery tick (`src/farmbench/engine/machinery-system.ts:154-155,299-300`); yard-tank restock is scheduled by `refuel` when `machineId` is empty (`machinery-logistics.ts:226-229`).
- **Persisted state + invariants.** `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel` are optional seams (`src/farmbench/engine/state/land-state.ts:56-58`); money amounts are safe-integer checked (`src/farmbench/engine/state/invariants.ts:896-904`).
- **Observation / alert.** `get_machinery_status` reports `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `inFuelRegime`, and a `setupHint` when not in the regime (`src/farmbench/tools/registry/machinery.ts:260-275`); `buildObservation.fuel` reads `fuelL`/`reserveL` that do not exist on MachineState (TM-08).
- **Ledger / NAV settlement.** Fuel posts to `fuel` expense and `cash`; bulk tiers apply at 500 L/1,000 L (`src/farmbench/engine/fuel-pricing.ts:15-42`). A short component in `mix_tmr` returns `INSUFFICIENT_INVENTORY` with no fuel or cash movement (`inputs.ts:522-535`).
- **Exact symbols / evidence class.** All **source-verified**. Bulk-discount and reserve arithmetic are source-derived; no runtime price/draw probe was performed.
