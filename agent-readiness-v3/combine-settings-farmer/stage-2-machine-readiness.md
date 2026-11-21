# Stage 2 — Machine readiness

## Intended behavior

`lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear` and `#Shop, parts and preventive maintenance` specify that machines accumulate hours, lose condition, break down, need service/repair with quoted parts and downtime, can be grounded, and face cold-start risk. Section 4 of the prompt names `MACHINE_SERVICE_INTERVAL_HOURS`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineGrounded`, `coldStartFailureRisk`, and `fullConditionValueCents`.

## What works now

- Service cadence is real: `MACHINE_SERVICE_INTERVAL_HOURS = 100` (`src/farmbench/engine/machinery.ts:23`) and `machineHoursUntilService` (`:28-35`) is published in `get_machinery_status`. `schedule_maintenance` sets `maintenanceScheduled` and runs the service at Night (`src/farmbench/tools/registry/machinery.ts:543-583`).
- Wear/condition/value are live: `applyMachineWear` (`:47-62`) updates condition, engine hours, and resale from a stable basis (`fullConditionValueCents`, `:125-132`), so repairs cannot compound NAV.
- Breakdowns are rolled and grounded: `breakdownHazard` (`:65-75`) and `rollBreakdown` (`:88-105`) run in the machinery tick (`src/farmbench/engine/machinery-system.ts:110-140`); a breakdown sets `outOfService`, a `readyTick`, and pauses the active order; `machineGrounded` (`:233-235`) gates activation (`registry-work-order-activation.ts:117`) and scheduler capacity (`src/farmbench/engine/scheduler/capacity.ts:66`). A grounded-machine pause surfaces a recovery notice naming `repair_machine` and `activate_work_order` (`lat.md/tools#Agent tools#Observations`).
- Repair with price, parts lead time, and downtime is reachable: `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:30`, using `repairDowntimeDays` at `:167` and `repairQuoteCents`/`repairPartsDelayDays` in `machinery.ts:372-429`) and the `manage_shop` seam (`src/farmbench/engine/shop.ts:244`, `lat.md/machinery-labor#...#Shop, parts and preventive maintenance`).
- Cold starts have a live effect: in-freezing-season operations without winter diesel add `COLD_START_UPSET_PCT` to the breakdown probability (`machinery-system.ts:121-129`), and fuel/cold notices are emitted (`:734,807`).
- Calibration is live and probe-confirmed: `calibrate_equipment` on `combine_class7` returned `OK` with `calibratedDay:1`, `nextDueYearIndex:1`; overdue calibration raises rotor loss in the machinery tick (stage 3).

## What is broken or missing now

- `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:642-648`) has no production caller — the live cold-start effect is carried by `COLD_START_UPSET_PCT` in `machinery-system.ts:127`, so the published helper is dead code, not a functional gap. (N-07)
- There is no tool to set the machine-level `combineSettings` seam or `rockTrap.engaged` (stage 4/6). A combine can be serviced, repaired, calibrated, and fitted with a header, but its persistent tune and trap cannot be configured outside a per-order `harvest_field` call. (N-06)

## Exact fixes

1. Remove `coldStartFailureRisk` or route `machinery-system.ts:127` through it so the documented helper is the single source of cold-start probability.
2. Extend `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:19-28`) with `combineSettings` and `rockTrapEngaged` arguments that write the `land-state.ts:59-61` seams, then have `get_machinery_status` publish them (stage 1).
