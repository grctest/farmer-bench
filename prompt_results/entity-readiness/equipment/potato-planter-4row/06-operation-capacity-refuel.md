# Stage 6 — Operation, capacity, buffers and refuel

**Verdict: functional in source, with PLANTER-01 (Low) on the published rate.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Seed buffer | `consumeSeedInventoryForPlantOrder` debits `seed-potato` from inventory at 2200 lb/ac × acres; an order with no matching inventory stays queued with `SEED_INVENTORY_SHORTFALL` and `enablingTool: 'order_input'` | `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`, `src/farmbench/engine/scheduler/index.ts` | source-verified |
| Integer quantities | `seedUnits` is rejected unless `Number.isSafeInteger(seedUnits) && seedUnits > 0` | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Diesel price | `dieselQuoteCentsPerL` uses the published diesel product (120 c/L fallback) + fuel shocks/macro; `deliveredFuelPriceCentsPerL` adds 15 c/L delivery and the bulk tier (2% at 500 L, 5% at 1000 L, no stacking) | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Fuel reserve | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` refuses to draw below the reserve and marks the tank dry when the request exceeds usable litres | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | source-verified |
| Burn model | `machineFuelBurnL` = hours × L/h × (1 + calibration + terrain + quality uplifts), rounded to 0.01 L | `src/farmbench/engine/machinery.ts#machineFuelBurnL` | source-verified |
| Fuel is on the tractor | The planter's `fuel_capacity_l` is null, so the field pass burns the power unit's tank; the planter has no tank of its own | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Dry tank pause | A dry tank pauses the active order with `machine refuel — tank dry` | `src/farmbench/engine/machinery-system.ts` | source-verified |
| Capacity | 3 ac/h from catalog `acres_per_hour`; dispatch multiplies by `machineWorkRateFactor` and slip; partial progress stops at the stored boundary | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | source-verified |
| Service gate | An order whose unit is overdue for its 100 h / 500 km service is refused `DUE_SERVICE` | `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |

## Trace

- **Dispatch:** `runScheduler` claims the fleet slot, computes `productiveHours`,
  advances coverage, and posts the fuel burn at the power unit's `fuel_l_per_hour`
  or the catalog-kind fallback (12 L/h default).
- **Buffers:** the seed hopper is inventory-backed; the diesel buffer is the tank
  reserve floor of 5 L.
- **Persisted state:** `inventory` lots, `extendedSystems.inputMarketSeedConsumption`,
  `machine.fuelTankL`, `workOrder.progressPct` / coverage runs.
- **Observation:** `SEED_INVENTORY_SHORTFALL` alert (input-market observation),
  `FUEL_RESERVE_LOW` / `FUEL_EMPTY` notices with `enablingTool: 'refuel'`.

## Finding

- **PLANTER-01 (Low, open) — the published work-order rate is the catalog 3 ac/h,
  not the condition-scaled rate.** `areaRateAcH` is published on the order from
  `acres_per_hour`; condition scaling (and, per F-02, no planter scaling at all)
  is applied only at dispatch inside `productiveHours`. A planning read therefore
  overstates a worn unit's pace.
  Fix: publish an effective `areaRateAcH` (catalog rate × machineWorkRateFactor ×
  attachment factor) on the readout, or label the field as nameplate.
  Regression: +a condition-55 planter advertises its derated ac/h; −a condition-100
  planter still advertises 3 ac/h.