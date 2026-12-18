# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional**

Mixing burn, diesel pricing, reserve protection and feed-lot buffers are live and source-verified. The **refuel surface refuses the wagon**, so the 100 L virtual tank cannot be replenished and repeated mixing dead-ends at the 5 L reserve (High, TMR-TANK-FUEL). There is also no catalog tank capacity (Medium, TMR-TANK-CATALOG).

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Burn rate | Catalog `fuel_l_per_hour: 5`; `mix_tmr` reads it and calls `machineFuelBurnL(hours, rate, 0, terrainUplift)`. Mixing hours = max(0.25, totalKg / 2,000). | source-verified — `equipment.json#tmr_mixer`; `engine/machinery.ts#machineFuelBurnL`; `tools/registry/inputs.ts` lines 947–965. |
| Diesel quote | `dieselQuoteCentsPerL` uses catalog base (120¢/L fallback), shocks and macro coupling. | source-verified — `engine/machinery.ts#dieselQuoteCentsPerL`. |
| Delivery pricing | `deliveredFuelPriceCentsPerL` adds 15¢/L fee, then 2% at 500 L / 5% at 1,000 L, no stacking. | source-verified — `engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`; `machinery.ts#deliveredFuelPriceCentsPerL`. |
| Reserve / empty tank | `fuelBurnAgainstReserve` never draws below `FUEL_TANK_RESERVE_L = 5`; `lowFuelReserveObservation` raises `FUEL_RESERVE_LOW`. `mix_tmr` returns `FUEL_RESERVE_LOW` with `enablingTool: 'refuel'` and no fuel is charged. | source-verified — `engine/machinery.ts#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#lowFuelReserveObservation`; `inputs.ts` lines 978–992. |
| Feed buffers | Each component lot quantity is validated against inventory (`quantityKg > lot.quantity` → `INSUFFICIENT_INVENTORY`); consumed quantities are deducted and the `tmr-ration` lot created. `storageCapacityAvailable` exists as the generic structure-capacity helper. | source-verified — `inputs.ts` lines 690–732, 1071–1092; `engine/storage-logistics.ts#storageCapacityAvailable`. |
| Short component | `INSUFFICIENT_INVENTORY` (non-destructive, no partial ration, no fuel charge) but no `enablingTool` named — TMR-SHORT-COMPONENT-HINT (Low). | source-verified — `inputs.ts` lines 676–685, 707–715. |
| **Refuel dead-end** | `refuel` returns `POWER_UNIT_REQUIRED` whenever `machine.fuelCapacityL === undefined` and the catalog row has `fuel_capacity_l === null`. The wagon is minted by `catalogFuelStamp` with `{}` (null tank) and `mix_tmr` only writes `fuelTankL`, never `fuelCapacityL`. Both yard and pump sources hit the same guard. | source-verified — `tools/registry/machinery-logistics.ts#refuelToolEntry` lines 879–899; `tools/registry/machinery.ts#catalogFuelStamp` lines 153–173; `inputs.ts` lines 1060–1070. |
| Tank default | `mix_tmr` uses `TMR_DEFAULT_TANK_CAPACITY_L = 100` when `fuelTankL` is absent; no catalog capacity and no published tank on the machine. | source-verified — `tools/registry/inputs.ts` line 127, 978; `equipment.json#tmr_mixer` `fuel_capacity_l: null`. |
| Attach/travel | `checkMachineConfigure` charges `ATTACH_SWITCH_HOURS` (0.5 h) × `SWITCH_TRAVEL_KMH` only when an attachment actually changes; the TMR mix path charges no attach/travel because the wagon is not switched via a work order. | source-verified — `engine/machinery.ts#checkMachineConfigure` lines 955–980. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Each mixing hour consumes diesel at the catalog 5 L/h | source-verified | Pass |
| 15¢/L delivery + 2%/5% bulk tiers and 5 L reserve block empty tank | source-verified | Pass |
| Short component queues non-destructively with no partial ration/no fuel charge | source-verified | Pass (hint missing — Low) |
| Wagon can be refuelled after its tank drops to reserve | source-verified | **Fail** — TMR-TANK-FUEL (High) |
| Catalog tank capacity exists | committed-artifact | **Fail** — TMR-TANK-CATALOG (Medium) |

## Stage findings

- **TMR-TANK-FUEL (High, Open).** `mix_tmr` persists `fuelTankL` but the refuel guard classifies the tankless wagon as an implement needing a tractor, so no recovery path exists once the reserve is reached. Fix: give the wagon a catalog/fleet `fuelCapacityL` (or exempt a fuel-burning specialist from the implement guard) and let `refuel` target it; keep the reserve code non-destructive and name `refuel`. Regressions in `findings-and-fixes.md`.
- **TMR-TANK-CATALOG (Medium, Open).** Add `fuel_capacity_l` to the `tmr_mixer` row so status, mix and refuel read one published number instead of a hard-coded 100 L.
- **TMR-SHORT-COMPONENT-HINT (Low, Open).** Add `enablingTool` (e.g. `buy_product`/`place_input_order`) to the component-short `INSUFFICIENT_INVENTORY` result.

Back to [README index](README.md).
