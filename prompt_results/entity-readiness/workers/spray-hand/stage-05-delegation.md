# Spray-hand stage 5 — Task assignment, review and delegation

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Spray task kind with specialty + both certs | `task-assignments.ts#TASK_KIND_SPECS.spray` :109–115, `TaskKindToSpecialty` :454–455 (`spray`/`spray_guard` → `spray_hand`) | source-verified |
| Work order binds via `manage_workforce` + mapping | `workforce.ts` registry `hire`/`specialty`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION.spray` :251 | source-verified |
| `operatorQualifiedForOperation` re-checked at execution | `scheduler/index.ts` call sites :941, 1283–1368, 1807–1919, 2256 | source-verified |
| `noShowProbFor`, `reliabilityScoreFor` affect attendance/dependability | `task-assignments.ts#reliabilityScoreFor` :419–427, `#noShowProbFor` :432–438; `rollTaskAttendance` used by duty passes | source-verified |
| `ORG_OWNER_ID` governs delegation | `delegation.ts#ORG_OWNER_ID = 'W-owner'` :30; `verifyTask` reviewer checks :266–370; `delegateWorkOrder` :823–859 | source-verified |
| Review/rejection rolls back without consuming chemicals/minting quality | `createSprayWorkOrder` guard returns pre-mutation; `delegation.ts#verifyTask` failed-critical flag → wage withholding (`labor.ts#settleWorkerPay`) | source-verified |
| Foreman cannot re-delegate spray | `delegation.ts#FOREMAN_TASK_ALLOWLIST` :660–674; `foremanCanAssignOrder` blocks spray/harvest | source-verified |

## Trace

`assign_task`/`delegate_work_order` → `task-assignments.ts#planChore` (chore hours + cap) / `delegation.ts#delegateWorkOrder` (delegated-hand preference survives queue) → scheduler prefers that hand while free and qualified → `verify_task` at review → Night `advanceDelegationNight` fails critical unreviewed work closed. No quality or cash minted on a rejected order.
