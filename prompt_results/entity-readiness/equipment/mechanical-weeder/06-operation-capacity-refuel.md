# 6. Operation, capacity, buffers and refuel

## Scope anchor

There is no seed or grain buffer for a weeder, so diesel governs: 120¢/L plus
15¢ delivery, bulk 2% at 500 L and 5% at 1000 L, 5 L reserve enforced by
`machineFuelBurnL` before the order starts. Condition, `machineHoursUntilService`
and weather scale field capacity across 6.1 m; a partial field stops at the
stored boundary; an empty tank queues refuel rather than silently completing.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Diesel price/delivery | `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` = 120, `#FUEL_DELIVERY_FEE_CENTS_PER_L` = 15, `#FUEL_BULK_DISCOUNT_TIERS` (500 L→2%, 1000 L→5%, no stacking), `#deliveredFuelPriceCentsPerL`; `engine/machinery.ts#dieselQuoteCentsPerL` | Delivery cost is added per litre and a single bulk tier applied to the delivered quantity. | source-verified |
| Reserve floor | `engine/machinery.ts#FUEL_TANK_RESERVE_L` = 5, `#fuelBurnAgainstReserve` (line 1568), `#machineFuelBurnL` (line 1627) | Usable fuel is tank − 5 L; `dry` when requested burn exceeds usable; `machineFuelBurnL` computes `hours × rate × (1 + calibration + terrain + quality)`. | source-verified |
| Pre-flight fuel gate | `tools/registry-work-order-activation.ts` (lines 1070-1110, `FUEL_PREFLIGHT_SESSION_HOURS = 1`) | Before activation, projects one session's burn against `usableL`; insufficient returns `FUEL_RESERVE_INSUFFICIENT` with `enablingTool: refuel`. | source-verified |
| Burn per work order | `engine/machinery-system.ts#workOrderFuelBurnL` (line 925), `#fuelRateLPerHour` (line 819), `#terrainFuelUplift`, `#regimeFuelUplift` | Uses the machine's catalog/engine rate plus terrain (mud/frozen/forced), fuel quality and regime uplifts. Only the tractor's power unit burns fuel; the implement has no tank. | source-verified |
| Dry tank | `machinery-system.ts` dry-tank pause (lines 640-654), `applyFuelReserveNotices` (line 2468), `FUEL_RESERVE_LOW_ALERT_CODE` | A dry machine pauses the order `machine refuel — tank dry`; observation publishes the dry/refuel recovery (`enablingTool: refuel`) and the low-reserve notice. No pass completes on an empty tank. | source-verified |
| Field capacity | `physics.ts#planOperation`, 6.1 m width × 6 kph × 0.8 → `areaRateAcH ≈ 7.2`; scheduler × `machineWorkRateFactor(condition)` (`scheduler/index.ts` 1124-1129) | Weather/condition scale productive hours through `machineWorkRateFactor`, which is 0 when grounded. | source-verified |
| Partial field boundary | `engine/scheduler/work-orders.ts#advanceWorkOrder` (lines 1198-1215) | `workedAcres = min(remaining acres, hours × areaRateAcH)`; `progressPct` capped at 100; an order completes at the stored boundary and does not over-run. Zoned orders do the same per zone with float snapping. | source-verified |
| No input buffer | `weed` order has no seed/fertilizer product requirement | A `weed` order needs no inventory lot; only machine, operator, fuel and field conditions. | source-verified |

## End-to-end trace

`start_work_order(weed)` → activation pre-flight `workOrderFuelBurnL` →
`FUEL_RESERVE_INSUFFICIENT` if too low. `runScheduler` → `advanceWorkOrder`
(partial boundary) → `postWorkOrderCosts` (brown diesel expense for
non-tank machines; tank regime expensed at refuel) → `createMachinerySystem`
draws the tank (`fuelBurnAgainstReserve`), pauses on dry, posts
`FUEL_RESERVE_LOW` notice → `refuel` tool reloads the machine.

## Verdict

**Fully functional (source-verified)** for the fuel and capacity loop.
Runtime not probed.
