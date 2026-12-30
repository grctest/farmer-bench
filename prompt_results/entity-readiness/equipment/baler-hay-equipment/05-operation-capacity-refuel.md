# 5. Operation, capacity, buffers and refuel

## Scope

Field capacity from the 1.5 m width and 75 hp; operator-hours and tractor diesel burn; the 120¢/L quote + 15¢/L delivery + bulk 2%/5% tiers and 5 L reserve; no phantom baler fuel; travel/attachment timing; storage buffers; wet-windrow refusal at completion.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| 1.5 m width drives area rate | `src/farmbench/engine/machinery.ts` catalog; `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity` (584; `working_width_m` from the baler row, speed fallback `PUBLISHED_WORK_SPEED_KMH = 6`) → `planForZoneRequest` | source-verified | Pass (1.5 m × 6 kph × 0.8 efficiency → `areaRateAcH`) |
| Tractor-only fuel (no baler tank) | `equipment.json` `baler fuel_capacity_l: null, fuel_l_per_hour: null`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` (925) skips machines with null capacity/rate and no tank | source-verified | Pass — no phantom baler fuel |
| Diesel quote 120¢ basis + shocks/macro | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (1499); `DIESEL_PRICE_CENTS_PER_L = 120` | source-verified | Pass |
| +15¢ delivery, bulk 2% @500 L / 5% @1000 L | `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L` (15), `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`; `machinery.ts#deliveredFuelPriceCentsPerL` | source-verified | Pass (no stacking) |
| 5 L unreachable reserve | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` (5), `#fuelBurnAgainstReserve` | source-verified | Pass |
| Work-order fuel post | `scheduler/index.ts#postWorkOrderCosts` (2152) prices burn at the delivered price; on-board tank posts wear only (tank draw in machinery tick) | source-verified | Pass |
| Travel / attachment time charged | `checkMachineConfigure` → `switchHours` 0.5 + `switchKm`; `MAX_SWITCH_HOURS_PENDING = 8`; consumed in scheduler | source-verified | Pass |
| Storage buffer respected | `src/farmbench/engine/forage.ts#baleForage` → `storageCapacityAvailable` (925); `STORAGE_FULL` refusal names `nextStorage` / `enablingTool` | source-verified | Pass |
| Wet windrow refused at completion | `baleForage` (1068) `WET_BALING_COMBUSTION_RISK` | source-verified | Pass |
| Yard delivery price floor mismatch | `fuel-pricing.ts#fuelDeliveryCostCents` clamps to 120¢ | source-verified | **Fail — F-BAL-08** |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `refuel` (order 73), `manage_forage schedule op=bale_forage`; `get_machinery_status` publishes fuel interface. |
| Registration / availability | `machineryLogisticsToolEntries` (refuel), `forageToolEntries`. |
| Handler | `createOperationWorkOrder` derives `areaRateAcH`; scheduler computes `workOrderFuelBurnL` from the bound tractor; `postWorkOrderCosts` posts `fuel`+`cash` (or wear only for a tank machine); `baleForage` mint deducts the `storage` cost per kg. |
| Engine mutation | `applyMachineWear` on the working machine(s); `machine.fuelTankL` drawn via `fuelBurnAgainstReserve`; `baleForage` mints the `hay` lot and marks the windrow `baled`. |
| Scheduler / Night caller | `createSchedulerSystem` progress + cost posting; `createMachinerySystem` tank draw; `advanceForageNight` spoilage. |
| Persisted state & invariants | `machine.fuelTankL`, `workOrder.areaRateAcH`, `progressPct`, `extendedSystems.forage.lots`. |
| Observation / alert | `manage_forage status` storage headroom; `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`, `STORAGE_FULL` (`nextStorage`/`enablingTool`). |
| Ledger / NAV settlement | `postWorkOrderCosts` debits `fuel`/`repairs` and credits `cash`; `baleForage` debits `storage`. |
| Exact source symbol(s) | `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL`; `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`; `src/farmbench/engine/forage.ts#baleForage`. |

## Detail

- **Capacity** — the 1.5 m working width is the authoritative implement row; the baler publishes no `acres_per_hour`, so the plan derives it from width × speed. An agent's caller geometry is echoed as ignored.
- **Fuel** — a tractor-drawn baler consumes the tractor's diesel only; the baler has no fuel regime (no onboard tank created because `fuel_capacity_l` is null).
- **Reserve** — a dry tank stalls the order after drawing down to 5 L.
- **Buffers** — a full storage refuses the bale, leaves the windrow readable, and suggests another storage or `sell_forage`.

## Finding

- **F-BAL-08 (Low)** — yard-delivery price floor at 120¢ (shared with the tractor's fuel path).

## Stage status

**Fully functional (source-verified).** No runtime probe.
