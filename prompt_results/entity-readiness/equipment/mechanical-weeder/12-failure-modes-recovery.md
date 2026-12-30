# 12. Failure modes and recovery

## Scope anchor

Force each guard: non-trafficable soil, missing/unqualified tractor/operator,
dry tank, grounded machine, overdue service, cold start, clean field, rejected
quote or sale. Each rejection should be specific, non-destructive and disclose
the next enabling tool; no path may mint cash, duplicate the asset, half-apply a
pass or strand a queued order; `assertStateInvariants` must hold across every
failure and retry.

## Guard matrix

| Failure | Where | Code | Enabling tool | State preserved? | Class |
|---|---|---|---|---|---|
| Untrafficable field | activation `workWindowGateForOrder` (registry-work-orders.ts 1100); scheduler pauses (index.ts 986/1264/1834/1912) | window code / `WORK_ORDER_PAUSED` (`field not trafficable`) | `advance_one_day` / `get_field_status` | Yes: no progress, no ledger on the refused create; pause is resumable. | source-verified |
| Frozen ground | `machinery-system.ts` 300-315 | `FROZEN_GROUND` notice, paused `paused_weather` | `get_field_status` | Yes: order paused, resumable. | source-verified |
| Missing tractor / no implement | `machineCapabilityVerdict` mountedOperation gate | `IMPLEMENT_INCOMPATIBLE` | `configure_machine` / `buy_machine` | Yes: no order activation. | source-verified |
| Implement under-powered | `checkMachineConfigure` (machinery.ts 955) | `IMPLEMENT_INCOMPATIBLE` (`implement needs 75 hp...`) | `configure_machine` | Yes. | source-verified |
| Unqualified operator | `equipmentOperationSafetyGate` (workforce.ts 290) | `NOT_CERTIFIED` / `INSUFFICIENT_SKILL` | `manage_workforce` | Yes. | source-verified |
| Busy machine / operator | activation 1132-1150 | `MACHINE_BUSY` / `OPERATOR_BUSY`; saturated crew queues `phase_capacity` | `activate_work_order` / `get_action_capacity` | Yes. | source-verified |
| Dry tank / low fuel | activation pre-flight `FUEL_RESERVE_INSUFFICIENT`; `machineCapabilityVerdict` `FUEL_EMPTY`; `machinery-system` dry pause | explicit code | `refuel` | Yes: tank not drained below 5 L; no wear on the dry tick. | source-verified |
| Grounded machine | `machineGrounded` (<40) in activation and scheduler | `MACHINE_OUT_OF_SERVICE` / `MACHINE_GROUNDED` | `repair_machine` | Yes. | source-verified |
| Overdue service | `machineServiceOverdue` in capability verdict | `DUE_SERVICE` | `schedule_maintenance` | Yes. | source-verified |
| Cold start (tractor) | `machineCapabilityVerdict` (line 290) | `COLD_START_REFUSED` | `refuel` (winter diesel) | Yes. | source-verified |
| Cold exposure (implement) | Night `applyMachineColdExposure` | `MACHINE_COLD_EXPOSURE` notice | `lay_up_machine` | Condition loss applied once/night (bounded), no state corruption. | source-verified |
| Laid up | activation 1446 | `MACHINE_LAID_UP` | `unlay_machine` / `draw_machine_from_layup` | Yes. | source-verified |
| Clean field | activation 968-978 | `WEED_PRESSURE_BELOW_THRESHOLD` | `scout_field` | Yes. | source-verified |
| Large weeds | activation 983-993 | `WEED_TOO_LARGE_FOR_MECHANICAL` | `spray_field` (mentioned in completion data) | Yes. | source-verified |
| Hoe on broadcast / tight rows / closed canopy | activation 907-965 | `HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH`, `CANOPY_CLOSED` | configure/plan | Yes. | source-verified |
| Repair rejected | `repair_machine` guards | see stage 8 | per code | Yes: all guards before writes; one once-keyed posting. | source-verified |
| Sale rejected | `sell_machine` / auction handlers | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `PRECONDITION_FAILED` | per code | Yes: no cash/asset move before guards. | source-verified |
| Double purchase | `duplicateEquipmentAcquisition` | `DUPLICATE_EQUIPMENT` | `sell_machine` | Yes; idempotent replay returns the existing asset. | source-verified |

## Invariants and recovery

`runner/dispatcher.ts` line 1660 calls `assertStateInvariants(nextState)` on
every post-invoke state, so a failed/rejected call leaves the prior state and a
successful one is validated before commit. Paused orders keep their progress and
resume via `activate_work_order` / `resume_work_order` / `get_work_order_resume`;
repair completion resumes the persisted `repairResumeWorkOrderIds`.

## Verdict

**Fully functional (source-verified)** for specific, non-destructive rejection
and recovery paths.
