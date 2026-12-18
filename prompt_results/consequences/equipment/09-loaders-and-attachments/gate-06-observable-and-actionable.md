# Gate 6 - Observable and actionable

**Verdict: PARTIAL.** Fuel reserve, service due, breakdown/pause, fire, storm, cold exposure and infrastructure due/failure are observable with ids and an enabling tool. Attachment mismatch, loader tip/safety, spill and construct-defect consequences are not observable because they either have no live check or no state.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `get_observation`, `get_infrastructure_status` (59.94, `*`), `get_structure_status` (59.95, `*`), `get_drainage_status` (60.01, `*`), `get_notices`, `get_work_orders`, `get_machinery_status` |
| Registration/availability predicate | Read tools are `*` phase; notices are in `buildObservation` |
| Handler | `observeToolEntries`; `infrastructureToolEntries`; `buildObservation` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Notice writers: `runScheduledMaintenance`, `applyMachineColdExposure`, `settleMachineFireLoss`, `advanceInfrastructureNight`, scheduler pause path |
| Persisted state | `notices[]`, machine readiness fields, asset rows |
| Observation/alert | `infrastructure.machines[]` with `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `condition`, `grounded`, `available`, `readyTick`, `enablingTool`; `fuel.machines[]` with `lowReserve`, `alertCode`, `usableFuelL`; `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED`, `MACHINE_COLD_EXPOSURE`, `MACHINE_FIRE`, `MACHINE_STORM_DAMAGE`, `FUEL_RESERVE_LOW`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_<KIND>`, `FLOOD_ASSET_DAMAGE`, `DRAINAGE_RUNOFF_PERSISTED`; `NOTICE_TOOL_BY_CODE` maps `MACHINE_BREAKDOWN`/`MACHINE_GROUNDED` to `repair_machine`, `REPAIR_COMPLETED` to `activate_work_order`, `FUEL_RESERVE_LOW`/`FUEL_GELLING_RISK` to `refuel`, `MACHINE_COLD_EXPOSURE` to `lay_up_machine`, `MACHINE_LAID_UP` to `unlay_machine` |
| Recovery action | Every notice names an enabling tool: `refuel`, `schedule_maintenance`, `repair_machine`, `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `lay_up_machine`, `activate_work_order` |
| Buyer/disposal gate | Status rows expose condition/resale so an agent can price a sale before listing |
| Ledger/NAV settlement | None at read time |
| Exact source symbol(s) | `src/farmbench/engine/observe.ts#buildObservation` lines 266-302, 3111-3196; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `#applyMachineColdExposure`, `#settleMachineFireLoss`; `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Evidence class | source-verified |

## Earliest actionable signal per consequence

| Consequence | Earliest signal | Enabling tool | Before loss? |
|---|---|---|---|
| Fuel exhaustion | `fuel.machines[].lowReserve` / `FUEL_RESERVE_LOW` and `FUEL_EMPTY` refusal | `refuel` | Yes |
| Service overdue | `SERVICE_DUE` notice + `DUE_SERVICE` binding refusal | `schedule_maintenance` | Yes (refusal after the fact, notice at the same Night) |
| Breakdown | Paused order alert with `pausedReason` and repair tool | `repair_machine`, `activate_work_order` | After loss, recovery visible |
| Cold start | `coldStartRiskPct` + `COLD_START_REFUSED` refusal | `refuel` (winter grade) | Yes |
| Cold exposure | `MACHINE_COLD_EXPOSURE` notice with machine id and temperature | `lay_up_machine` | After the overnight loss; comparator row is advisory |
| Fire | `MACHINE_FIRE` notice with before/after condition and ready tick | `repair_machine` | After loss; cleanup is automatic at Night |
| Storm/flood | `MACHINE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices | `repair_machine` / `protect_flood_assets` | After loss; protection before the next night |
| Infrastructure due/failure | `INFRASTRUCTURE_INSPECTION_DUE` / `INFRASTRUCTURE_FAILED_<KIND>` with failed ids | `inspect_infrastructure_asset` / `repair_infrastructure_asset` | Due warning before failure; failure after |
| Drainage derate | `get_drainage_status.infrastructureServiceFactor` | `repair_infrastructure_asset` | Yes (read) |
| Wrong attachment | Only `configure_machine` response `WRONG_ATTACHMENT` | `configure_machine` | No proactive alert exists |
| Overload | Only `configure_machine` response `LOADER_OVERLOAD` | `configure_machine` | No proactive alert exists |
| Tip/rollover injury | None | None | No |
| Spill | None (no trigger) | `get_machinery_status` would read a spill that never exists | No |
| Construct defect | None (no defect state) | None | No |

## Notes

- Every published enabling-tool hint is validated by `validateRegisteredToolReference` against provider-visible registry names, so the hints that exist do not point at phantom tools.
- The configure response's `loaderMisuse` payload is not mirrored into a notice or deadline; it is only visible to the caller that already passed `misuseOverride`.
- `get_infrastructure_status` exposes `overdueDays`, `daysUntilDue`, `serviceFactor` and `blockingCode`, which is the strongest actionable read for ditch/culvert/lane/entrance assets.

## Positive/negative scenarios

- Positive: run the loader toward the reserve and the next `get_observation` shows the low-reserve row with `alertCode` and `enablingTool: refuel` before the tank is dry.
- Negative: configure forks for `grade` without `subTask`; no alert, notice or deadline is produced anywhere, and `get_observation` shows nothing about the mismatch.
