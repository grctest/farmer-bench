# Stage 7 - Operation, capacity, buffers and refuel

Verdict: **Partial** (source-verified). Fuel pricing/reserve and service/condition scaling are live; the flower cooler's *capacity* is not enforced when a cut is booked, only its existence and serviceability.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Diesel price/delivery/bulk bands | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#FUEL_TANK_RESERVE_L`; `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate` | source-verified | Pass |
| Burn respects reserve | `#machineFuelBurnL` + `#fuelBurnAgainstReserve`; dry tank pauses the order ("machine refuel - tank dry") | source-verified | Pass |
| Condition/service/weather scale the cut rate | `#machineWorkRateFactor`; `machineServiceOverdue` -> `DUE_SERVICE`; `weatherWearMultiplier`/work windows | source-verified | Pass |
| Partial field stops at stored boundary | zone progress/coverage in `src/farmbench/engine/scheduler/index.ts` | source-verified | Pass |
| Cooler existence/serviceability gates the cut | `src/farmbench/engine/crop-completion.ts` calls `flowerCoolingGate` (line 1442); refusal queues the order with the stand intact and names the enabling tool | source-verified | Pass |
| Cooler bunch capacity gates the cut | `flowerCoolerCapacityGate` (`src/farmbench/engine/infrastructure-assets.ts:506`) is used only by advisory observation (`src/farmbench/engine/observe-alerts.ts:2469`), not by the harvest settlement | source-verified | **Fail** |
| Tractor drives the cutter and pays fuel | harvest order's bound machine is the power unit; `postWorkOrderCosts` debits `order.machineId` | source-verified | Pass |

## Trace

`harvest_field` (flower stand) -> harvest work order -> activation binds a tractor power unit and the cutter attachment -> scheduler progress -> completion -> `flowerCoolingGate` -> `postFlowerCutLabour` -> `harvestToInventory` -> observation.

## Findings

- `FC-M1` (Medium): cut volume is not bounded by cooler capacity. See [findings-and-fixes.md](findings-and-fixes.md).
