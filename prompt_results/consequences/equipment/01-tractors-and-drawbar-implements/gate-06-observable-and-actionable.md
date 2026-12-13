# Gate 6 — Observable and actionable

`get_machinery_status`, work-order/field observations, `get_upkeep`, shop/repair
alerts or equivalent must disclose cause, severity, asset ids, deadline and
recovery tool in time to act.

**Gate verdict: PASS for wear/fuel/service/breakdown/cold/fire/lay-up; PARTIAL
for calibration due-levels; FAIL for cleaning and machine spill.**

## Observation inventory

| Consequence | Observation | Cause/severity/ids/deadline/recovery | Source |
|---|---|---|---|
| Condition, hours, outOfService, readyTick, parts, downtime, resume list | `get_machinery_status` | ids + condition + readyTick; recovery tool not always named in the row | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| 100 h/500 km service due | `get_machinery_status` `hoursUntilService`, `dueInKm`; `SERVICE_DUE` notice names `schedule_maintenance` | yes | same; machinery-system |
| Low fuel | `usableFuelL`, `lowFuelReserve`, `FUEL_RESERVE_LOW` notice | yes | same |
| Cold start | `coldStartRiskPct`, `freezing`, `coldExposureApplicable`; `COLD_START_REFUSED` activation code names `refuel` | yes | same; machine-capability |
| Breakdown/grounding | Order pause reason + `MACHINE_GROUNDED` notice names `repair_machine` | yes | machinery-system |
| Structural implement break | `IMPLEMENT_STRUCTURAL_BREAK` notice with enablingTool `repair_machine` | yes | machinery-system |
| Fire | `MACHINE_FIRE` notice: condition before→after, readyTick, repair tool, posted loss | yes | machinery-system |
| Cold exposure | `MACHINE_COLD_EXPOSURE` notice with temperature and lay-up advice | yes | machinery-system |
| Lay-up | `laidUp`, `layUpYearIndex/Day`, `sprayerLayUp`; `MACHINE_LAID_UP` gate names `unlay_machine` | yes | machinery status; machine-capability |
| Calibration | raw `calibrationDays` map only; overdue must be derived by the agent from `CALIBRATION_INTERVAL_DAYS`; per-cause notices (`TYRES_UNCALIBRATED`, `CULTIVATOR_DEPTH_UNCALIBRATED`) exist but only inside the guarded loop | partial | machinery-system |
| Cleaning/fouling | no public notice or field; `machineSpillObservation`/`machineFireObservation` are not wired into status | **fail** | machinery-logistics |
| Machine spill | notice only exists once a spill exists; it cannot be created | **fail** | machinery-system |

## Gaps

- **F2/F3/F4:** no observation can disclose cleaning fouling, machine spill or
  on-board fuel contamination because no writer/registry entry exists.
- `get_machinery_status` does not publish `spill`, `lastFireEventId` or
  `fuelContaminationPct`, and the dedicated observation helpers
  ([[src/farmbench/engine/machinery.ts#machineSpillObservation]],
  [[src/farmbench/engine/machinery.ts#machineFireObservation]]) have no caller.
- Calibration due is derivable but not stated; a never-calibrated machine shows
  an empty map, which is also the "no routine" shape.

## Evidence

Source-verified. Whether a human agent actually notices these notices at seeds
1/2/3: **not re-probed**.
