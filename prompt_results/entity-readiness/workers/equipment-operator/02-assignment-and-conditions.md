# Stage 2 — Best and worst assignment and working conditions

**Verdict: Partially functional (source-verified).** Every listed bad assignment has an explicit, specific rejection gate in `operatorQualifiedForOperation`, `registry-work-order-activation.ts` and `scheduler/machine-capability.ts`. Best assignments (calibrated, capable machine + qualified, certified, rested operator) pass. Cold-start and overdue-calibration debits are real and observable, not silent.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `activate_work_order`, `delegate_work_order`, `assign_task`, `check_machine_configure`, `calibrate_equipment` are single registry entries with closed schemas | Pass |
| **Reachable** | Operator binding requires `operatorQualifiedForOperation`; machine binding requires `machineCapabilityVerdict`; caller cannot inject qualification | Pass |
| **Executed** | Each rejection originates in the activation evaluator, not the scheduler's generic fallback | Pass |
| **Effective** | Qualification consumes persisted worker certs/skill/fatigue/hours, not tool arguments | Pass |
| **Observable** | Worker observation has `qualifiedOperations`, `blockedHauls`, `certifications`, `fatigue`, `hoursUsedToday`; machine alerts name calibration/cold-start enabling tools | Pass |
| **Durable** | Binding persists on the work order; rejected bind leaves state unchanged (no hours consumed) | Pass |

## Complete trace

- **Operator qualification predicate:** `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275`):
  - owner path: owner fatigue < 90, CDL/haul gate;
  - hired path: employed, not foreman-blocked for the operation, `workerAvailable(order.lastProgressHours)`, `withinOperatorDailyShiftCap`, spray duty commitment, `skill >= FIELD_WORK_MIN_SKILL` (0.5), specialty match (`SPECIALTY_FOR_OPERATION`), specialty `minSkill` floor, spend authority, spray cert pair, haul skill + `cdlGateForHaul`, `equipmentOperationSafetyGate` (`equipment_training`).
- **Constants (exact):** `SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator'` (`scheduler/index.ts:198`), `HAUL_MIN_SKILL = 0.5` (`scheduler/index.ts:201`), `WPS_REQUIRED_CERTIFICATION = 'wps_handler'` (`scheduler/index.ts:204`); `FARM_CDL_EXEMPT_MILES = 150` (`task-assignments.ts:212`); `FIELD_WORK_MIN_SKILL = 0.5` (`src/farmbench/engine/labour-ramp.ts:14`).
- **Specific activation rejections** (`src/farmbench/engine/scheduler/registry-work-order-activation.ts`):
  - spray with no `sprayer_applicator` → `NOT_CERTIFIED`; `evaluateWorkSafety('pesticide_handling')` with no `wps_handler` → `REGULATORY_BLOCK`; specialty mismatch → `SPECIALTY_REQUIRED`;
  - haul with skill < 0.5 → `INSUFFICIENT_SKILL`; haul beyond 150 mi without `cdl` → `cdlGateForHaul` / `REGULATORY_BLOCK`;
  - machine operation without `equipment_training` → `equipmentOperationSafetyGate` (`NOT_CERTIFIED`/`REGULATORY_BLOCK`);
  - hours already used/cap exceeded → `withinOperatorDailyShiftCap(2h)` → `DAILY_HOURS_EXCEEDED`; owner `OWNER_HOURS_EXCEEDED`;
  - fatigue ≥90 / injury / illness → `OPERATOR_EXHAUSTED`;
  - PPE not allocated → `PPE_REQUIRED`.
- **Machine pre-bind gates:** `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts`): `MACHINE_OUT_OF_SERVICE`, `TRUCK_DOUBLE_BOOKING`, `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `COLD_START_REFUSED` (fuelTank present, `winterDiesel !== true`, freezing), `FUEL_EMPTY`, `FUEL_REQUIRED`. Work window: `workWindowGateForOrder` / `workWindowOperationForOrder` (`src/farmbench/engine/work-windows.ts`).
- **Cold start & calibration:** `coldStartFailureRisk` / `COLD_START_UPSET_PCT` / `COLD_WEAR_MULTIPLIER` (`src/farmbench/engine/machinery.ts`), `calibrationOverdue` + `CALIBRATION_INTERVAL_DAYS` (no record = overdue); calendar debits (planter 8%, sprayer 5%, combine 5% fuel uplift; sprayer applied-rate error when overdue). Observed via machine alerts mapping to `calibrate_equipment` / `refuel_machine` (`observe-alerts.ts:5680-5687`).
- **Persisted state / invariants:** work order `operatorId`, `lastProgressHours`, machine calibration/fuel fields; rejected bindings return the original state.
- **Ledger / NAV settlement:** none until work progresses; calibration consumes worker-hours through the labour path and stamps a calibration debit.

## Findings

- No new defects. The rejection codes are specific and non-destructive; cold-start and overdue calibration produce the documented debits rather than hiding them.
