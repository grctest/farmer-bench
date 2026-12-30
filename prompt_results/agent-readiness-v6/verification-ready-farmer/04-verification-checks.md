# 04 — Verification checks

**Stage scope.** `verify_field` (`action=verify`, phase `M/A/E`) with the eight check kinds `dig_check`, `stand_count`, `coverage_check`, `spray_card`, `loss_check`, `bin_probe`, `feed_audit`, `calibration_check`. Trace prior-order lookup, machine condition, operator skill, calibration, logged actions, synthetic check-order completion, priced findings, follow-up orders, notices and persisted outcomes.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — one `verify_field` entry, domain `scheduler`, phase `M/A/E`, closed `inputSchema` with all 8 kinds enumerated and aliases (`checkKind`/`check_kind`/`check`) |
| Reachable | Pass — needs a complete prior order and, for the six field checks, a serviceable machine + operator; standalone audits need only an operator; `NO_OPERATOR` names `manage_workforce` |
| Executed | Pass — validates prior order status, zone, machine, operator fatigue, then builds and completes a synthetic `verify_field` work order (standalone audits skip the machine) |
| Effective | Partial — effectData/machine settings and persisted ration/moisture readings drive findings; but `calibration_check` can never fire (VRF-03), missing-record binds to the latest complete order of the operation rather than the inspected order (VRF-04), and machine condition/skill come from the inspector, not the prior order (VRF-05) |
| Observable / recoverable | Pass — result carries `finding`, `reasons`, `reworkHours`, `downstreamCode`, `extraCostCents`, `followUpOrderId`, `auditId`; `NOTICE-VERIFY-<verifyId>` emitted only on `ISSUE_FOUND`; duplicate same-day check returns the recorded outcome with `duplicate: true` |
| Settled / durable | Partial — `recordVerificationOutcome` persists bounded records (`MAX_VERIFICATION_OUTCOMES=200`); clean-audit credit posting is unreachable (VRF-01) |
| Repeatable / economical | Partial — same-day idempotent; `priceMissingRecord` capped at 5,000c/outcome and rework cap; but the missing-record path is effectively unreachable in a normal run (VRF-04) |

## Full trace

| Check kind | Operation verified | Prior lookup / required records | Evaluation (effect) | Priced downstream (tool layer) | Evidence |
|---|---|---|---|---|---|
| `dig_check` | `plant` | any complete prior order; requires a bound `plant` log (`recordActionForCheck`) | `effectData.kind === 'plant_crop'`, depth, down-force band, plate/meter crop match, tender cleared, skill ≥ 0.5 | missing record → `priceMissingRecord`; otherwise notice only | `src/farmbench/engine/verification.ts:520`, `:534` |
| `stand_count` | `plant` | same | same + `targetPopulationPerAcre`; finding re-seeds | follow-up `plant` order `<id>-R` with `replant: true`, `replantFeasible` | `verification.ts:345`, `scheduler.ts:966` |
| `coverage_check` | `spray` | requires bound `spray` log | nozzle, pressure/boom/carrier bounds, calibration | missing-record re-file; otherwise notice | `verification.ts:570`, `:581` |
| `spray_card` | `spray` | same | same as coverage + calibration overdue | drift target standing −5, complaints +1; `SPRAY_DRIFT_RECORD` | `verification.ts:389`, `scheduler.ts:1006` |
| `loss_check` | `harvest` | requires bound `harvest` log | combine settings in range; missing settings | missing-record re-file; otherwise notice | `verification.ts:599`, `:609` |
| `bin_probe` | `harvest` | same + metered grain moisture from inventory lot | combine settings, wet-grain (`>15%`), `NO_MOISTURE_READING` | 5% value dock per matching lot; `BIN_SPOILAGE_RESPONSE` | `verification.ts:430`, `scheduler.ts:1037` |
| `feed_audit` | standalone | no field operation; needs `state.rationSpecs` + herd feedLot | component count vs spec, skill | 1,500c `labor`/`cash` ration correction; `FEED_RATION_CORRECTION` | `verification.ts:402`, `scheduler.ts:1025` |
| `calibration_check` | standalone | no field operation | only `input.calibrationOverdue === true` → `calibration_overdue` | 5,000c `professional_fees`/`cash` recalibration if overdue — **unreachable** (VRF-03) | `verification.ts:471`, `scheduler.ts:1059` |

## Registry / dispatcher parity

- `verify_field` is registered once in `schedulerToolEntries` (`src/farmbench/tools/registry/scheduler.ts:625`, order 16, domain `scheduler`, action `verify`, phase `M/A/E`).
- The provider schema is hand-written and closed (`additionalProperties: false`) and names `workOrderId`/`work_order_id`, `checkKind`/`check_kind`/`check`, `zoneId`/`zone_id`, `machineId`/`machine_id`, `operatorId`/`operator`/`operator_id`, `instructionText`, and the four caller reading fields (which the description says are ignored — `verificationReadingsForOrder` reads persisted state).
- `validateToolArgs` admits the enum values; `normalizeToolArgKeys` maps snake-case ids before the handler; an unknown kind returns `VALIDATION_ERROR` with `validCheckKinds`.
- `verify_field` needs a machine for the six field checks; `UNKNOWN_ID` is returned when absent. Standalone audits pass by construction (see VRF-03).

## Rejection / rollback paths

All pre-check rejections return the original state unchanged and name the cause: `UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_COMPLETE`, `ZONE_NOT_FOUND`, `VALIDATION_ERROR` (bad kind), `UNKNOWN_ID` (machine), `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR` (with `enablingTool: manage_workforce`), `OPERATOR_EXHAUSTED`, `UNKNOWN_FIELD`. Over-capacity returns `OVER_CAPACITY` with `enablingTool: end_phase` and the activated state (the staged verify order may remain queued). Duplicate same-day checks return the stored outcome and do not re-charge.

## Persistence and invariants

`recordVerificationOutcome` writes `extendedSystems.verification.outcomes` keyed `workOrderId:checkKind:yearIndex:day`, capped at 200, and asserts shape in `assertVerificationState` (`invariants-extra.ts:2486`). `verificationFieldsFor` derives `checks/issues/missingRecords/reworkHours/auditReady` from current (non-delegation) outcomes plus `operationsLogCoverage` and `chainAuditReport`.

## Findings in this stage

- **VRF-01 (Critical)** — `auditReady` requires `chainAuditReport.traceable`, which is unreachable.
- **VRF-03 (High)** — `calibrationKindForCheck('calibration_check')` is `null`, so `verify_field` passes `calibrationOverdue: undefined` for that check; `evaluateVerificationCheck`'s standalone branch only pushes `calibration_overdue` when `input.calibrationOverdue === true`. The audit always returns `PASS`, and the 5,000c recalibration cost/response never occurs.
- **VRF-04 (High)** — `verify_field` calls `evaluateVerificationCheck({... state})` without `workOrderId`. Inside, `verificationEvidenceForState(..., undefined)` selects the **last complete work order of `VERIFY_CHECK_OPERATIONS[checkKind]`**, not the `prior` order being checked. The missing-record finding therefore tests whichever order is latest for the operation, can be a false positive on a documented prior order and a false negative on an undocumented one, and never binds to the inspected order.
- **VRF-05 (Medium)** — `completeWorkOrder` clears `machineId`/`operatorId` (`withReleasedBindings`, `work-orders.ts:814`). `verificationResourcesForOrder` only reads those cleared fields, so it returns no readings for any completed prior order; the check grades the inspector's booked `machine.condition` and inspector `worker.skill` (or 1.5 default), contradicting the description ("Consumes machine condition … and the original machine settings").
- **VRF-11 (Low)** — `evaluateVerificationCheck` pushes `calibrationFindingForCheck` twice for `stand_count`, `spray_card` and `bin_probe` (top-level `input.calibrationOverdue` block plus the branch block), producing duplicate identical reasons.
- **VRF-14 (Low)** — the caller-supplied audit readings (`rationComponentsFed`, `grainMoisturePct`, …) are declared in the schema and accepted, then ignored in favour of persisted state (they are not echoed in `ignoredArgs`), so the "caller readings are ignored" contract is only visible in prose.

## Runtime status

Not re-probed. The finding table above is derived by reading `evaluateVerificationCheck`, `VERIFY_CHECK_OPERATIONS`, `verificationEvidenceForState`, `verificationResourcesForOrder` and the `verify_field` handler; no dispatcher call was executed.
