# Stage 4 — Settings, depth and calibration

**Stage verdict: Fully functional**

## Claim under test

A pass has a validated working depth and pass count; `applyFieldOperationCompletion` consumes them so a proper pass prepares a seedbed and flushes weeds while a shallow/invalid pass does not silently do full work. `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`/`applyCalibrationConsequences` provide a live depth/tyre seam for this implement. An agent must not be able to label a pass "seedbed ready" while soil/weed state stay unchanged.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Depth/pass validation | `planTillEffect` rejects depth ≤0 or >20 and passes outside integer 1..3 with `VALIDATION_ERROR`; emits `till_soil {depthCm, passes}` | `src/farmbench/tools/registry-work-orders.ts#planTillEffect` (~L413-458) | source-verified |
| Deep-till settings | `planDeepTillEffect` validates workingDepthCm/shankSpacingCm against `MACHINE_PHYSICS_BOUNDS` | same (~L471-547) | source-verified |
| Seedbed from settings | `tillPassQuality(depth, passes)`; stamp `seedbedPrepared = depthCm>=10 && passes>=1`, `seedbedQuality`, `seedbedYearIndex` | `src/farmbench/engine/crop-operations.ts#tillPassQuality`, `applyFieldOperationCompletion` (~L1583-1587, ~L1871-1913) | source-verified |
| Weed flush from settings | `tillWeedMultiplier` (0.6..0.97) multiplies `field.weedSeedbank` on the till write | `crop-operations.ts#tillWeedMultiplier`, applyFieldOperationCompletion (~L1590-1593, ~L2021) | source-verified |
| Missing effect = no seedbed | `tillEffect === undefined → seedbedQuality = 0`, no seedbed stamp; weed multiplier falls back to 0.9 | applyFieldOperationCompletion (~L1872-1888) | source-verified |
| Depth gauge is a live calibration kind | `CALIBRATION_KINDS` includes `'cultivator_depth'`; `CALIBRATION_INTERVAL_DAYS['cultivator_depth']=365` | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (~L39-91) | source-verified |
| Depth gauge coarsens seedbed | `CULTIVATOR_DEPTH_SEEDBED_FACTOR = 0.8` applies when `calibrationOverdue('cultivator_depth')` | `crop-operations.ts#CULTIVATOR_DEPTH_SEEDBED_FACTOR` (~L126), applyFieldOperationCompletion (~L1864-1878) | source-verified |
| Depth gauge raises fuel | `CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT=0.03` via `regimeFuelUplift` when `till && overdue('cultivator_depth')` | `calibration.ts#CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT` (~L362); `machinery-system.ts#regimeFuelUplift` (~L977-1008) | source-verified |
| Live overdue consequence + notice | `applyCalibrationConsequences` emits `CULTIVATOR_DEPTH_UNCALIBRATED` notice naming `calibrate_equipment` | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (~L1356-1365) | source-verified |
| Calibration action + applicability | `calibrate_equipment {kind}` requires a catalog-applicable kind; tillage→`['cultivator_depth']`, and `tyres` is published | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (~L98, ~L117) | source-verified |
| Published intervals | planter 365, sprayer 180, combine 365, tyres 365 (as documented) | `calibration.ts#CALIBRATION_INTERVAL_DAYS` | source-verified |

## Full trace

- **Public tool / schema.** `start_work_order {depthCm, passes}` (schema min/max on both); `calibrate_equipment {kind, machineId, workerId}` (hand-written schema, closed).
- **Registration/availability.** `start_work_order` in `schedulerToolEntries`; `calibrate_equipment` in `machineryLogisticsToolEntries`; both spread once.
- **Handler → engine mutation.** Work-order creation validates and stores `till_soil` effect. On completion, `applyFieldOperationCompletion` reads the bound machine's `calibrationDays['cultivator_depth']`, computes `depthGaugeOverdue`, and writes seedbed/weed/residue/compaction state. At Night, `regimeFuelUplift` charges the 3% gauge fuel uplift; `applyCalibrationConsequences` emits a once-per-day notice.
- **Scheduler/Night.** The calibration consequence hooks run inside `createMachinerySystem` alongside wear/service; `calibrateToolEntry` stamps the calibration day and consumes worker hours through the labour path (no separate cash line per description).
- **Persisted state / invariants.** `field.seedbedPrepared/seedbedQuality/seedbedYearIndex`, `field.weedSeedbank`, `field.residueKgHa`, `field.compaction`, `machine.calibrationDays` persisted; post-invoke invariants check finite numeric fields.
- **Observation.** `CULTIVATOR_DEPTH_UNCALIBRATED → calibrate_equipment`, `TYRES_UNCALIBRATED → calibrate_equipment`, `CALIBRATION_STATUS → calibrate_equipment` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE` ~L4429-4434).
- **Ledger/NAV.** Seedbed/weed changes are physical state (no direct NAV line); quality feeds later planting/settlement through the persisted field state. Gauge fuel uplift posts through the work-order fuel ledger path.
- **Recovery.** Stale gauge → `calibrate_equipment {kind:'cultivator_depth'}`; invalid depth/passes → `VALIDATION_ERROR` before order append (non-destructive).

## Rejection codes verified

`VALIDATION_ERROR` (depth/passes out of band), `INVALID_TILL_SETTINGS` (deep settings), `NO_COVERED_STORAGE`/freeze gating on calibration (per `calibrateToolEntry` description). Non-destructive.

Back to [index](README.md).
