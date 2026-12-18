# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `manage_forage {action:'schedule', operation:'bale_forage'}`, `createOperationWorkOrder`, `activate_work_order`, `refuel`, `place_input_order` / yard diesel delivery, `get_action_capacity`. | source-verified |
| Registration / availability | Capacity tools phase-gated; `hire_contractor` hidden when external labor disabled; `refuel` (machinery-logistics.ts, order 73, M/A/E); yard delivery arrives next morning. | source-verified |
| Handler | `registry-work-orders.ts#createOperationWorkOrder` → `#planOperationCapacity`; `scheduler/index.ts#runScheduler`, `#postWorkOrderCosts`; `machinery-logistics.ts#refuelToolEntry`. | source-verified |
| Engine mutation | `machinery.ts#machineFuelBurnL` (hours × catalog rate × calibration/terrain/quality uplift); `machineFuelBurnL` applies to the tractor power unit only (baler `fuel_capacity_l: null`, no `fuelTankL` stamped → no phantom baler fuel). | source-verified |
| Scheduler / Night caller | `scheduler/index.ts#postWorkOrderCosts:2127–2204` charges burn/wear; `machinery-system.ts#createMachinerySystem` draws the tank (`fuelBurnAgainstReserve`, 5 L reserve) and posts `FUEL_RESERVE_LOW`; `applyDeliveryNotices` restocks the yard tank. | source-verified |
| Persisted state / invariants | `order.areaRateAcH`, `remainingDistanceKm`, `switchHoursPending`, `machine.fuelTankL`, `state.inventory` diesel lot grade/stamp. Invariants bound fuel and order numerics. | source-verified |
| Observation / alert | `get_machinery_status` publishes `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `usableFuelL`, `lowFuelReserve`, `setupHint` for tankless implements; `capacityTruthView` publishes governing constraint; `FUEL_RESERVE_LOW` names `refuel`. | source-verified |
| Ledger / NAV | Fuel = burned litres × `dieselQuoteCentsPerL` (catalog 120¢/L fallback, shocks/macro) + `deliveredFuelPriceCentsPerL` delivery 15¢/L and bulk tiers; on-board machines credit diesel inventory, others credit cash. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — implement width, hours and tractor diesel burn are disclosed; `refuel` and input-order delivery are reachable; capacity tool reports the real fleet/crew slots.
- **Executed** ✅ — a bale order consumes tractor diesel and operator hours; attach 0.5 h and 8 kph switch travel charged; storage capacity checked at completion.
- **Effective** ✅ — 1.5 m width governs `areaRateAcH` (caller width echoed ignored), operator-hours and fuel derived from catalog, no phantom baler tank; wet windrow refused at completion with cost reversal.
- **Observable / recoverable** ✅ — low-reserve and delivery notices name enabling tools; a dry tank stalls the order without phantom wear (`machinery-system.ts:511–516`).
- **Settled / durable / repeatable** ✅ — bulk tiers 2% @ 500 L / 5% @ 1,000 L, no stacking; 5 L reserve; one posting per order; retry rebinds and charges once.

## Evidence matrix

| Mechanic | Value | Source |
|---|---|---|
| Catalog burn basis | rate from tractor row; capacity from width/speed | `registry-work-orders.ts#planOperationCapacity`, `machinery.ts#machineFuelBurnL` |
| Diesel base / delivery | 120¢/L, +15¢/L | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L` |
| Bulk tiers | 5% @ 1,000 L, 2% @ 500 L, no stacking | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` |
| Reserve | 5 L floor | `machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` |
| Onboard regime | baler has no tank | `equipment.json:409` (`fuel_capacity_l: null`); `machinery.ts#catalogFuelStamp` |
| Storage buffer | `storageCapacityAvailable(used, capacity)` | `storage-logistics.ts#storageCapacityAvailable:762`; `forage.ts#baleForage:1087–1117` |

Back to the [pack index](README.md).
