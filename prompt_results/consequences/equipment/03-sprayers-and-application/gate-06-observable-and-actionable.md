# Gate 6 — Observable and actionable

**Evidence class: source-verified.**

## Observation surfaces

| Signal | Emitted by | Fields (cause / severity / ids / deadline / enabling tool) |
|---|---|---|
| `SPRAYER_UNCALIBRATED` notice | `machinery-system.ts#applyCalibrationConsequences` | `code`, day/year, message "Uncalibrated sprayer over-applies by 15% with 7.5% overlap waste"; no explicit `enablingTool` on the notice object |
| `SPRAYER_BOOM_DRAINED` notice | `layUpToolEntry` | message names the drained boom; enabling `manage_sprayer clean` referenced in text |
| `sprayerhygiene:<machineId>` alert | `sprayer-hygiene.ts#sprayerHygieneAlerts` | `id`, `kind: event`, severity `medium`, `enablingTool: 'manage_sprayer clean'` |
| `sprayerhygiene:boomspill:<id>` alert | same | severity `high`, `enablingTool: 'manage_sprayer status'` (comment states no containment tool exists — F-03) |
| `sprayerhygiene:expired:<productId>` alert | same | severity `medium`, `enablingTool: 'manage_sprayer inventory'` |
| `SPRAY_DRIFT_COMPLAINT` notice | `crop-interventions.ts#applySprayDriftComplaints` | neighbour id, field id in message |
| `MACHINE_FIRE` notice | `machinery-system.ts#settleMachineFireLoss` | condition before/after, readyTick, "Use repair_machine after the ready tick"; `enablingTool` absent on this notice object |
| `MACHINE_SPILL` / `MACHINE_SPILL_UNREPORTED` | `machinery-system.ts#settleMachineSpills` | litres, kind, contained flag, spread field/implement, operator exposure; `enablingTool: 'get_machinery_status'` |
| `SPILL_CONTAIN_DEFERRED` / `SPILL_CLEANUP_DEFERRED` | same | amount vs cash; `enablingTool: 'get_machinery_status'` |
| `MACHINE_COLD_EXPOSURE` | Night cold exposure pass | machine condition loss; message names `lay up before the freeze` |
| `PEW`/`REI_OVERRIDE_ILLNESS` | `registry-work-order-activation.ts` | supervisor id acknowledged, WPS violation recorded |
| `SPRAY_STOP_BREACH` | `crop-operations.ts` | which cutoff (rain/wind) was breached, rebook cost applied |
| `EXPIRED_STOCK_APPLIED` | `crop-operations.ts` | supervisor override, expired product on field |
| `MACHINE_GROUNDED` / `FROZEN_GROUND` | `machinery-system.ts` | paused order id, "below 40 condition", "Use repair_machine" |
| `NO_CAPABLE_EQUIPMENT` / `IMPLEMENT_INCOMPATIBLE` | `machine-capability.ts` | operation, machine id, enablingTool `configure_machine` |
| `DUE_SERVICE` | `machine-capability.ts` | `enablingTool: 'schedule_maintenance'` |
| `COLD_START_REFUSED` | `machine-capability.ts` | `enablingTool: 'refuel'` |
| `LABEL_VIOLATION` | `work-order-label-checks.ts` / `createSprayWorkOrder` | `blocks` list of reasons per zone, product/field ids |
| `UNCLEANED_CHANGEOVER` | `createSprayWorkOrder` | field, product, `sprayerMachineId`; enabling tool is discoverable from `sprayChangeoverRefusal` |
| Observation: spray stop forecast | `observe-views.ts` (`sprayStop`, lines ~5786) | drift decision, work-window code, enabling `manage_work_windows` |
| Observation: resistance | `observe-views.ts` (`same-mode resistance … blocks another spray`) | field-level resistance gate read |

## Gate-6 concerns

1. **Dead alert**: `sprayerhygiene:boomspill:*` can never fire in a live run because nothing calls `recordBoomSpill` (F-03). It is an advertisement for an unreachable state with a read-only `enablingTool`.
2. **Missing enabling tool on notices**: `SPRAYER_UNCALIBRATED` and `MACHINE_FIRE` notices omit `enablingTool` (the alerts API normalises when present). An agent-facing alert should point at `calibrate_equipment`/`repair_machine`. (F-04).
3. **No dedicated calibration-overdue alert**: the only signal is the after-the-fact `SPRAYER_UNCALIBRATED` notice during the pass. There is no pre-pass observation naming `calibrate_equipment` and the overdue day. (`calibrationOverdue` is used in machinery-system and label complexity, but not surfaced as an observation alert.)
4. **SEVERITY**: residue is `medium`, expired storage `medium`, spill `high` — consistent.

## Actionability

- Every correction path exists: `manage_sprayer clean`, `manage_sprayer rinsate`, `manage_sprayer inventory`, `manage_sprayer notify`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `unlay_machine`, `buy_ppe`, `refuel`, `configure_machine`.
- For fire/spill cleanup the tool is not direct — Night settlement performs containment/cleanup automatically once cash allows (`settleMachineSpills`, `settleMachineFireCleanupsAtNight`), with deferral notices naming `borrow_operating_line`.

## Outcome

**Partially met.** Observation surfaces are extensive and include cause/ids/severity; gaps are the unreachable boom-spill alert, two notices without `enablingTool`, and no pre-pass calibration alert.
