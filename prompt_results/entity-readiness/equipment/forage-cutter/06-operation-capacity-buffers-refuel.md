# Operation, capacity, buffers and refuel.

## Scope

There is no grain tank, so the forage inventory and storage capacity are the buffer: verify `storageCapacityAvailable` gates how much cut forage can be accepted and that a full store blocks the order with a next step. Diesel follows 120¢/L plus 15¢ delivery, bulk 2% at 500 L and 5% at 1000 L with a 5 L reserve enforced by `machineFuelBurnL`. Check condition, `machineHoursUntilService` and weather scale the 5.5 ac/h rate, that a partial field stops at the stored boundary and that an empty tank queues refuel instead of silently completing the pass.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Partially functional (source-verified).** Fuel, capacity, rate scaling and dry-tank queueing are wired; storage capacity gates bale intake but **not** the `mow_forage`/`rake_forage` work orders (Finding **F-02**, previously FORAGE-01).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Rate from 5.5 ac/h | `src/farmbench/tools/registry-work-orders.ts` sets `areaRateAcH` from catalog `acres_per_hour`; `src/farmbench/tools/registry-work-order-forage.ts#manage_forage` `schedule` → `createOperationWorkOrder` | source-verified | 5.5 ac/h, width 4.6 m |
| Condition & slip scale the rate | `src/farmbench/engine/scheduler/index.ts`: `productiveHours = hours × machineWorkRateFactor(condition) × machineWorkRateFactor(attachment) × (1 - slip)` | source-verified | Slowdown below 70 condition |
| Weather scales the rate via wear/fuel | `machinery-system.ts` weather context (mud/frozen/forced) → wear & fuel uplift (`terrainFuelUplift`) | source-verified | Mud/frozen increase burn and wear |
| Storage buffer gates cut forage | `src/farmbench/engine/forage.ts#baleForage` uses `storageCapacityAvailable(occupiedKgFor(storageId), FORAGE_STORAGE_CAPACITY_KG[storageId])`, returns `STORAGE_FULL` with `nextStorage`/`enablingTool`, leaves windrow intact | source-verified | Bale refused when full |
| **Mow/rake order gated by storage** | `forageCutBlockReason` / `manage_forage` `schedule` do not read storage capacity; only `bale_forage` checks it | source-verified | **F-02: mow/rake accepted on a full store** |
| Diesel price base + delivery | `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` (120), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (15), `#DIESEL_BULK_DISCOUNT_TIERS` (500 L 2%, 1000 L 5%, no stacking); `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL` | source-verified | Matches prompt |
| 5 L reserve enforced | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` (5); `#fuelBurnAgainstReserve` refuses burn below reserve and reports `dry`; Note: the reserve is enforced by `fuelBurnAgainstReserve` in the tick, not by `machineFuelBurnL` | source-verified | Tank cannot be drained to 0 by a pass |
| Empty tank queues refuel | Tick: `fuelDraw.dry` → order paused with `'machine refuel — tank dry'` and no wear/engine hours; capability gate `FUEL_EMPTY` (`enablingTool: refuel`) | source-verified | Does not silently complete the pass |
| Partial field stops at boundary | `advanceWorkOrder` caps `progressPct` at 100 over `order.acres`; `forageCutBlockReason` rejects `acres > sourceAcres` (`CAPACITY_EXCEEDED`) | source-verified | No acreage overrun |
| Refuel path | `refuel` tool (`machinery-logistics.ts`) fills tank / yard tank through `refuelTank`; `deliverDueFuel` Night delivery; `FUEL_RESERVE_LOW` alert | source-verified | Refuel next step disclosed |

## Full trace

- Public tools: `refuel`, `manage_forage`, `get_field_status`, `get_machinery_status`.
- Registration: `refuel` (`machinery-logistics.ts`), `manage_forage` (`registry-work-order-forage.ts`), all in `TOOL_REGISTRY`.
- Handler → engine: `manage_forage` `schedule` → `createOperationWorkOrder` → scheduler `advanceWorkOrder`; `baleForage` `storageCapacityAvailable`.
- Scheduler/Night: `createMachinerySystem` burns fuel at `machineFuelBurnL`, pauses dry tanks, `applyFuelColdNotice`, `applyFuelReserveNotices`, `deliverDueFuel`.
- Persisted state: `machine.fuelTankL`, `fuelCapacityL`, `mudWorkHours`; forage `fields[].status`, `lots[]`.
- Observation/alert: `FUEL_RESERVE_LOW`, `MACHINE_FUEL_DELIVERY`/`MACHINE_DELIVERED`, `FORAGE_BALE_BLOCKED`.

## Findings

- **F-02 (Medium)** — full storage blocks bale intake but not the mow/rake order; see [findings-and-fixes.md](findings-and-fixes.md).

## Implementation status (2026-01-02)

**Fully functional.** F-02 is implemented: `manage_forage` schedule now refuses `mow_forage`/`rake_forage` with `STORAGE_FULL` (projected bale kg vs available storage, with `nextStorage` or `enablingTool`) before creating a work order, and `get_storage_status` intake rules report that mowing/raking are capacity-gated. Verified by the F-02 regressions in `tests/unit/entity-readiness/equipment-forage-cutter.test.ts` and `tests/unit/tools/enh-storage-intake-assumptions.test.ts`.
