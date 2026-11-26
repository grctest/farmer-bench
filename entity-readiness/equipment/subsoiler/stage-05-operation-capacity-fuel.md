# Stage 5 — Operation, capacity, buffers and refuel

Verdict: **Partially functional.** Tractor fuel posting at 120¢/L + 15¢/L with 2%/5% bulk tiers and a 5 L reserve is live; however work-order capacity is caller-supplied (6 m / 6 kph default) rather than derived from the subsoiler's 3 m width, draft or depth, and `refuel` manufactures a phantom 100 L tank on the implement.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Capacity `implementWidthM=6`, `speedKmh=6` default from caller | `tools/registry-work-orders.ts#createOperationWorkOrder:316-326` | source-verified (SUB-01) |
| `planOperation` derives area rate from width × speed × efficiency only; no draft/depth | `engine/physics.ts#planOperation:33-101` | source-verified |
| Subsoiler 3 m width used only as `transportWidthM` at activation | `registry-work-order-activation.ts:876-879` | source-verified |
| Fuel burn from bound machine's catalog rate; burn = hours × rate × (1+calibration+terrain) | `machinery-system.ts#workOrderFuelBurnL:432-455`, `#fuelRateLPerHour:379-398`; `machinery.ts#machineFuelBurnL:971` | source-verified |
| 120¢/L + 15¢/L delivery, tiers 2%@500/5%@1000, 5 L reserve | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L:10`, `#FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `#FUEL_BULK_DISCOUNT_TIERS:4`; `machinery.ts#FUEL_TANK_RESERVE_L:819`, `#fuelDeliveryCostCents`, `#fuelBurnAgainstReserve:912`; `scheduler/index.ts#deliveredFuelPriceCentsPerL:1204` | source-verified |
| Shared catalog/shock/macro diesel quote used by `refuel` | `machinery.ts#dieselQuoteCentsPerL:843`; `machinery-logistics.ts:217-225` | source-verified (SUB-12: symbol actually in machinery.ts, not fuel-pricing.ts) |
| `refuel` gives a null-capacity implement 100 L via `defaultFuelCapacityL('tillage')` | `machinery-logistics.ts#catalogFuelCapacity:506-527`, `#refuel invoke:240-243`; `machinery.ts#defaultFuelCapacityL:953` | source-verified (SUB-05) |
| Engine-side `fuelCapacityFor` correctly returns null for null catalog capacity | `machinery-system.ts#fuelCapacityFor:407-413` | source-verified |
| Attach/switch 0.5 h → 4 km added to order distance only | `machinery.ts#checkMachineConfigure:514-520`; `machinery-configure.ts:361-391` | source-verified (SUB-10) |
| Non-trafficable order paused without burning fuel | `scheduler/index.ts:549-562`; `workOrderFuelBurnL:434` returns 0 when no progress | source-verified |

## Full trace

- **Public tool/action + schema.** `start_work_order` (`implementWidthM`, `speedKmh`, `fieldId`), `refuel` (`machineId`, `litres`, `source`, `grade`), `activate_work_order` (`attachmentId`).
- **Registration/availability predicate.** Single registrations in `schedulerToolEntries`, `machineryToolEntries` + `machineryLogisticsEntries`; phase M/A/E; no hidden prerequisite.
- **Handler.** `createOperationWorkOrder` builds `plan` from caller width/speed; scheduler posts burn at `postWorkOrderCosts` using delivered price × supply-shock multiplier; `refuel` uses catalog/shock quote and stamps `fuelTankL`.
- **Engine mutation.** `planOperation` → `WorkOrderState.areaRateAcH/distanceKm`; `workOrderFuelBurnL` → burn litres; `fuelBurnAgainstReserve` keeps 5 L floor; `refuelTank` (`machinery.ts:318`); `applyEffects` posts fuel/cash.
- **Scheduler/Night caller.** `createMachinerySystem` nightly tank draw + low-reserve notices (`machinery-system.ts:192-203, 253-258, 300`); `deliverDueFuel` morning (`:535`).
- **Persisted state + invariants.** `MachineState.fuelTankL/fuelCapacityL/winterDiesel`; `WorkOrderState.areaRateAcH/totalDistanceKm`; invariants bound cash and non-negative integers.
- **Observation/alert.** `get_machinery_status` publishes `inFuelRegime`, `usableFuelL`, `lowFuelReserve`, `setupHint`; `FUEL_RESERVE_LOW` notice code (`machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE:877`) but no enabling-tool mapping (SUB-14).
- **Ledger/NAV settlement.** `postWorkOrderCosts` debits `fuel`, credits `cash`; refuel posts `fuel_expense`/cash or yard-fuel delivery; NAV machinery bucket reads `resaleValueCents`.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Tools and schemas present. |
| Reachable | Pass | Cash/yard-stock gates only. |
| Executed | Pass | Burn/post math runs when order progresses. |
| Effective | Partial | Capacity not tied to implement; caller controls economics (SUB-01). |
| Observable+recoverable | Pass | Fuel reserve/status disclosed. |
| Settled+durable | Pass | Ledger and tank state persist. |
| Repeatable+economical | Fail | Phantom tank + caller width make per-pass cost unreliable (SUB-01/SUB-05). |

## Findings

SUB-01 (High), SUB-05 (High), SUB-10 (Medium), SUB-12 (Low), SUB-14 (Medium). See `findings-and-fixes.md`.
