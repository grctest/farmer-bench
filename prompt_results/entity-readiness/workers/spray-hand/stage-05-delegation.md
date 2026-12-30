# Stage 5 — Task assignment, review and delegation

## Scope

`TASK_KIND_SPECS` includes the spray task kind; the work order binds the spray hand; `operatorQualifiedForOperation` is re-checked; no-show and reliability matter; `ORG_OWNER_ID` governs delegation; review/rejection rolls back without consuming chemicals or minting quality.

## Stage verdict

**Partially functional** — spray task kinds and delegation authority exist; the spray-duty path and skill-blind application limit the loop.

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Task specs | `TASK_KIND_SPECS.spray` requires `['sprayer_applicator','wps_handler']`; `spray_guard` requires no cert and halves drift odds via `sprayGuardCoverFactor`. `SPECIALTY_FOR_TASK_KIND.spray = 'spray_hand'`. | `engine/task-assignments.ts#TASK_KIND_SPECS`, `SPECIALTY_FOR_TASK_KIND`, `sprayGuardCoverFactor` | source-verified |
| Assignment / delegation | `assign_task` creates lifecycle tickets; `delegate_work_order` records preferred hand, returns `APPROVAL_REQUIRED` over `withinSpendAuthority`; `ORG_OWNER_ID = 'W-owner'`; `FOREMAN_SPAN_OF_CONTROL = 5`, `OWNER_SPAN_OF_CONTROL = 10`; foremen barred from spray/harvest delegation. | `engine/delegation.ts#ORG_OWNER_ID`, `delegateWorkOrder`, `withinSpendAuthority`; `engine/workforce.ts#withinSpendAuthority` | source-verified |
| Qualification re-check | `operatorQualifiedForOperation` is called at activation and on every scheduler tick; requires employed, specialty/spray certs, skill ≥ 0.6, `workerAvailable`, shift cap, spend authority. | `engine/scheduler/index.ts#operatorQualifiedForOperation` (lines 956, 1298, 1830, 1932, 2273) | source-verified |
| Attendance / reliability | `noShowProbFor` = `1 - reliabilityScoreFor` (default 0.85); `rollTaskAttendance` on duties/tasks; no-show docks reliability 0.05, morale and pay. | `engine/task-assignments.ts#noShowProbFor`, `reliabilityScoreFor`; `engine/workforce.ts#advanceStandingDuties` | source-verified |
| Review / rollback | `verifyTask` is the sole writer of `reviewState`; failed critical review withholds accrued pay (`failedReviewWithholdingCents`); `advanceWorkerPerformanceNight` scores reviewed outcomes. | `engine/task-assignments.ts#verifyTask`; `engine/labor.ts#failedReviewWithholdingCents`; `engine/worker-performance.ts#advanceWorkerPerformanceNight` | source-verified |
| Rollback on rejection | A refused `spray_field` returns before `createOperationWorkOrder`, so no chemical is reserved/consumed and no crop mutation is written; a failed activation keeps the order queued/paused rather than paid-and-dropped. | `tools/registry/field-work.ts`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Persisted state | `TaskAssignmentState` statuses (`declared/active/done/verified/failed/refused`), `workQuality`, `reviewState`; `WorkerSeamState.tasksCompleted/reworkCount/incidentCount`. | `engine/state/foundation-seams.ts#TaskAssignmentState`; `engine/worker-performance.ts` | source-verified |

## Trace summary

Spray sits in the closed task-kind table with both certifications. Delegation is bounded by `ORG_OWNER_ID` and the foreman blocklist, and every dispatch re-qualifies the worker. Because spray quality does not read the operator's skill (SPRAY-06), the "no-show / reliability" and performance dimensions only affect `spray_guard` cover and attendance, not the quality of the application itself. Rejection at booking is non-destructive.

## Findings referenced

- SPRAY-04, SPRAY-06.
