# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict:** Partially functional (`LCS-011`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Hopper buffer 400 kg with kit | only `MACHINE_FACTORY_OPTIONS` `weightKg: 400` (`engine/machinery.ts:694-699`) and `machine.configure.implementWeightKg` stamp (`machinery-configure.ts:243-272`); no inventory/hopper quantity field exists on `MachineState` | `source-verified` | Effective | **Fail as buffer** — 400 kg is stamped compaction weight, not a 400 kg hopper; no per-pass tonnage cap is derived from it |
| Real inventory debit of lime, no application above on-hand tonnes | `createLimeWorkOrder:88-98` checks `requestedTons ≤ availableTons`; `applyLimeWorkOrder:323-359` consumes lots and throws if remaining > 1e-7; invariant reserves fertilizer by inventory (`state/invariants.ts`); `postLedgerEntry` `fertilizer`/`inventory` (`:370-389`) | `source-verified` | Executed / Settled | Pass — no covert over-application in the standard whole-field path |
| Integer quantities | inventory lots permit finite non-negative quantities (`state/invariants.ts:894-975`), lime tons are fractional by design (product unit `t` in `soil_amendment.json`); money is integer cents | `source-verified` | Durable | Pass with caveat — tonnage is decimal, not integer; no safe-integer guarantee on tons, consistent with the catalog unit |
| Diesel 120¢/L + 15¢ delivery, 2%/5% bulk at 500/1000 L, 5 L reserve | `engine/fuel-pricing.ts` (`DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents`); `refuelToolEntry:214-225,358,552-554`; `FUEL_TANK_RESERVE_L = 5` (`machinery.ts:819`); `fuelBurnAgainstReserve:912-932`; `machineFuelBurnL:971-995` | `source-verified` | Effective | Pass — one shared quote; reserve floor enforced; burn cannot dip below 5 L and stalls the order (`machinery-system.ts:253-257,276-288`) |
| Machine capacity scaled by width / condition / weather across 12.2 m | `engine/scheduler/index.ts:598-602` applies `machineWorkRateFactor` and slip; `workWeatherContext`/`terrainFuelUplift` (`machinery-system.ts:97-140`); `working_width_m 12.2` is catalog truth but has **no** live consumer in duration/capacity math | `source-verified` | Effective | Partial — condition/weather scale capacity; the 12.2 m literal does not enter any work-rate formula |
| Partial field stops at stored boundary | work-order coverage masks `coverageGridForOrder`/`rasterizeOrderCoverage`, `commitZone`, `isOrderCoverageComplete` (`engine/scheduler/work-orders.ts`), `zoneFactor` (`zone-commit.ts:41-45`); zoning scopes `acres` (`registry-work-order-lime.ts:70-87`) | `source-verified` | Executed / Durable | Pass for realism zones; standard uses whole-field acres |
| Empty tank queues a refill rather than silently completing | `fuelBurnAgainstReserve` returns `dry` → `pauseWorkOrder(...,'machine refuel — tank dry', ...)` (`machinery-system.ts:276-288`); `FUEL_RESERVE_LOW` notice (`:923-952`); `refuel` schedules next-morning delivery (`machinery-logistics.ts:425-434`) | `source-verified` | Observable / Recoverable | Pass for machines in the fuel regime |
| Implement fuel capacity resolver parity | `machinery-logistics.ts#catalogFuelCapacity:505-528` falls back to `defaultFuelCapacityL(kind)` (spreader → 100 L) when catalog `fuel_capacity_l` is `null`; `machinery-system.ts#fuelCapacityFor:407-413` returns `null` for the same entry | `source-verified` | Effective | **Fail — `LCS-011`** (refuel invents a tank and 12 L/h burn on an implement catalogued as burning via the tractor) |

## Full end-to-end trace

- **Public tool / action + exact schema:** `apply_lime` (`M/A/E`, `tonsPerAcre`, `fieldId`, `spreaderId`, `zoneId`/`zones`, `trafficOverride`); `refuel` (`M/A/E`, generated schema `machineId`, `litres` integer, `source: yard|pump`, `grade: summer|winter`); `activate_work_order` (`machine_id`/`machineId`, `operator`); `get_machinery_status` (read).
- **Registration / availability predicate:** `apply_lime` `field-work.ts:360-370`; `refuelToolEntry` spread at `tools/registry/machinery.ts:841`; `layUpToolEntry` at `:842`; activation in `schedulerToolEntries`; all provider-visible, M/A/E.
- **Handler:** `createLimeWorkOrder:20-188`; `refuel:191-470`; `activateWorkOrder` `registry-work-order-activation.ts:80-189`; `orderYardFuel:613-666`.
- **Engine mutation:** lime lots debited (`crop-operations.ts:323-359`); `machine.fuelTankL`/`winterDiesel` stamped (`machinery-logistics.ts:291-304,376-395`); `scheduled` fuel delivery (`:584-598`); work-order pause (`:276-288`).
- **Scheduler / Night caller:** `runScheduler` advances coverage (`scheduler/index.ts:540-620,1540-1630`); `createMachinerySystem.run` draws fuel/wear (`machinery-system.ts:192-260`); `deliverDueFuel` at Morning (`:536-612`); `applyFuelReserveNotices` each tick (`:923-952`).
- **Persisted state + invariants:** `state.inventory` (lime t lots, diesel L lots), `machine.fuelTankL`/`fuelCapacityL`/`winterDiesel`, `workOrders[].status`/`pausedReason`, `state.scheduled` fuel deliveries; invariants `state/invariants.ts:475-535,894-975`.
- **Observation / alert:** `FUEL_RESERVE_LOW` (`machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE:877`), `FUEL_GELLING_RISK` (`machinery-system.ts:867-917`), `MACHINE_DELIVERED`; `get_machinery_status.usableFuelL`, `lowFuelReserve`, `setupHint` (`machinery.ts:263-275`).
- **Ledger / NAV settlement:** lime `fertilizer`/`inventory` posting (`crop-operations.ts:370-389`); fuel `fuel`/`inventory` on yard draw (`:398-417`) or `fuel_expense`/`cash` on pump (`:274-290`); delivered fuel `prepaid_expenses`/`cash` (`:563-575`); operating cost `fuel`/`repairs` debits (`scheduler/index.ts:1212-1253`).
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `machineFuelBurnL` and `fuelBurnAgainstReserve` both have live callers; `refuel` rejects `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS` without mutation; prices are catalog/state-derived except the explicit `trafficOverride` opt-in which prices extra wear/fuel.

## Finding references

- `LCS-011` — null-capacity implement refueled into a synthetic 100 L tank (Medium).
