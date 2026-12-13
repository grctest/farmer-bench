# Stage 5 - Task assignment, review and delegation

Stage verdict: **Fully capable technically, with one scope note**.

`TASK_KIND_SPECS.spray` names the specialty and both certificates; work orders bind through the activation gate that re-runs `operatorQualifiedForOperation`; no-show and reliability are persisted; and a rejected spray returns before chemicals are consumed.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Spec | `TASK_KIND_SPECS.spray` 2 h, min 0.6, critical, `requiredCertifications: ['sprayer_applicator','wps_handler']` (task-assignments.ts:115-121); `SPECIALTY_TASK_REQUIREMENTS.spray = 'spray_hand'` (461). |
| Binding | Activation calls `operatorQualifiedForOperation` (registry-work-order-activation.ts:456-490); scheduler re-checks each tick (scheduler/index.ts:935-957).
| Attendance | [[src/farmbench/engine/task-assignments.ts#noShowProbFor]] (433-446); [[src/farmbench/engine/task-assignments.ts#reliabilityScoreFor]] (419-431).
| Delegation | [[src/farmbench/engine/delegation.ts#ORG_OWNER_ID]] is the root manager (delegation.ts:40-70); foremen may not delegate spray (`FOREMAN_BLOCKED_OPERATIONS`, 541-552).
| Review | [[src/farmbench/engine/delegation.ts#verifyTask]] reviews lifecycle tickets (230-400).
| Rollback | Inventory check happens before work-order creation; a rejected activation returns before freight/settlement (registry-work-orders.ts:1984-2140).

## Findings

None at Medium or above.
