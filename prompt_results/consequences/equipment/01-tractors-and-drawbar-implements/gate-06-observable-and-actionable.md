# Gate 6 — Observable and actionable

**Verdict: Fully functional.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `get_machinery_status`, `get_upkeep`, `get_work_orders`, `get_field_status`, `get_notices`, `manage_shop` (status), `get_contractor_market`. |
| Registration / availability predicate | `get_machinery_status` is phase `*`; `get_upkeep` is `*`; no ordering needed. |
| Handler | Pure read of persisted state; returns `condition`, `engineHours`, `outOfService`, `hoursUntilService`/`dueInKm`, `grounded`, `delivered`, `availableDay`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, fuel regime (`fuelTankL`, `winterDiesel`, `coldExposureApplicable`), calibration projections (due/overdue kind + next due day + overdue days), lease status and contractor quotes. |
| Engine mutation | none — read-only. |
| Scheduler / Night caller | `observe.ts` builds observations from the same read-outs; `get_upkeep` reads `upkeep.items`. |
| Persisted state | The alerts are derived from the same fields the settlement reads (condition, service clocks, calibration stamps, fuel tank, cold-exposure counter, fouling). |
| Observation / alert | Codes: `FUEL_RESERVE_LOW` (one per machine-day at the 5 L floor), `FUEL_GELLING_RISK` (summer diesel on a freezing day), `SERVICE_DUE`, `MACHINE_GROUNDED`, `FROZEN_GROUND`, `IMPLEMENT_STRUCTURAL_BREAK`, `COLD_EXPOSURE`, `IMPLEMENT_FOULED`; plus `SERVICE_NOT_DUE` / `DUE_SERVICE` / `FUEL_EMPTY` / `COLD_START_REFUSED` codes returned at binding. |
| Recovery action | Every alert names an `enablingTool` (`refuel`, `schedule_maintenance`, `repair_machine`, `calibrate_equipment`, `clean_implement`, `lay_up_machine`, `hire_contractor`, `borrow_operating_line`). |
| Buyer / disposal gate | The sale quote, lien and lease flags read the same condition record. |
| Ledger / NAV settlement | `get_upkeep` returns the reserve and debt ledger so the cost of deferral is visible before it lands. |
| Exact symbols | `src/farmbench/tools/registry/machinery.ts#getMachineryStatusToolEntry`; `src/farmbench/tools/registry/finance.ts#get_upkeep`; `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `#machineServiceOverdue`, `#machineGrounded`; `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices`, `#applyFuelColdNotice`; `src/farmbench/engine/observe.ts#upkeepObservation`. |
| Evidence class | source-verified. |

## Earliest actionable observation per condition

| Condition | First disclosure | Actionable? |
|---|---|---|
| Dry / low reserve | `FUEL_RESERVE_LOW` notice + `fuelTankL` in `get_machinery_status` | Yes → `refuel` |
| Overdue service | `SERVICE_DUE` (and `hoursUntilService`/`dueInKm` in status) | Yes → `schedule_maintenance` (E phase) / `repair_machine` |
| Calibration due | status projection `due/overdue` with `next due day` + `overdueDays`; `CALIBRATION_OVERDUE` notice path | Yes → `calibrate_equipment` |
| Grounded machine | `MACHINE_GROUNDED` pause notice + `grounded` flag | Yes → `repair_machine` |
| Breakdown pause | `get_work_orders` paused status/reason + `outOfService` / `readyTick` + `repairResumeWorkOrderIds` | Yes → `repair_machine`, then `resume_work_order` |
| Cold exposure | `COLD_EXPOSURE` notice + `coldExposureApplicable` + `lastColdExposure*` | Yes → `lay_up_machine` before next freeze |
| Poor tillage conditions | Field status shows compaction / seedbed; `FROZEN_GROUND` notice; calibration overdue projection | Yes → wait out weather, calibrate, `clean_implement` |

## Blind spot

Machine fuel contamination has no alert because no public path can create it
(F-01). Lot contamination is observable through `get_inventory`.
