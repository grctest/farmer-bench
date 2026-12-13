# Verification - three-enterprise shared-capacity farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Contended resources: labour pool, flower cooler, power budget.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- One capacity pool derived from state (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#phaseCapacity`, `#parlorHoursForState`).
- Worker fatigue/overtime cycle (`src/farmbench/engine/labor-system.ts#dailyLaborCycle`).
- Deterministic, enterprise-fair ranking and single binding ownership (`src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`; `src/farmbench/engine/scheduler/index.ts`).
- Queue reason and resume path (`src/farmbench/engine/scheduler/carry-over.ts`; `src/farmbench/engine/scheduler/index.ts`).
- Shared cooler capacity and serviceability (`src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`).
- One power budget, fuel burn and wear (`src/farmbench/engine/power-system.ts#installedAutomationLoadKw`, `#advancePowerNight`; `src/farmbench/engine/automation-assets.ts#useAutomationAsset`).
- Daylight/phase gating (`src/farmbench/engine/work-windows.ts`; `src/farmbench/engine/clock.ts`).
- NAV buckets and forced-liquidation haircuts (`src/farmbench/engine/scoring.ts#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`).
- No `enterpriseId` in ledger or scoring (grep across `src/farmbench`).

## Not verified

- Any runtime three-enterprise schedule, cooler contention, fuel split or NAV figure.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability of the three-enterprise mix.

## Queries used

- `grep "capacityResourcesForState|availableSlotsFor|workOrders"` in `scheduler/index.ts`.
- `grep "sortWorkOrders"`, `grep "enterpriseId"` across engine/tools.
- `grep "dailyLaborCycle"`, `grep "flowerCoolerCapacityGate"`.
- `grep "installedAutomationLoadKw|powerAvailable"` in `power-system.ts`.
- Direct reads of the cited files.

## Environment limitations

None. No Input/output error was encountered.
