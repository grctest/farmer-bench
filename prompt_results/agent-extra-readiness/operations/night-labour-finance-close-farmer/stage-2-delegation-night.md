# Stage 2 - Delegation night

`src/farmbench/engine/delegation.ts#advanceDelegationNight` (`delegation.ts:429-521`).

## Live caller chain

- `src/farmbench/engine/labor-system.ts:664` (hired-labour Night path, before payroll).
- `src/farmbench/engine/labor-system.ts:541` through `runNightDomainPasses` when not already advanced.
- `src/farmbench/engine/labor-system.ts:651` in the no-labour branch on non-Night phases (see F2).
- `createLaborSystem` is the `labor` tick system, which runs before `finance` in `CANONICAL_SYSTEM_ORDER` (`tick.ts:33-50`).

## Does it fail closed on unreviewed critical work?

Yes, for **overdue** lifecycle tasks (`delegation.ts:441-482`):

- A task still pending past its day classifies as `critical` from `TASK_KIND_SPECS[task.kind].critical` (`:454`).
- `autoVerified` only when a non-owner manager seam has `autoVerify`, is still a live supervisor (`canSupervise`, `supervisorAvailable`), and `taskReviewScore >= reviewThreshold` (`:463-470`).
- Otherwise `failed = critical && reviewState === undefined && !autoVerified` (`:471`), and status becomes `failed` (`:472-481`).
- The failure records a verification outcome `ISSUE_FOUND` with reason `unreviewed_critical` (`:496-508`), which feeds `delegationVerificationTelemetry` (`verification.ts:727-742`).

A non-critical unreviewed task is closed as `done`, not failed - consistent with the "critical work fails closed" lens.

## What works

Unreviewed critical work cannot silently pass: it becomes a failed task with an explicit verification reason, visible to payroll (withholding) and performance scoring.

## What is missing

- The consequence lands on the worker's pay and score (F3) while the notice points at `verify_task`; the owner's review is the release path (F4).
- The ranking exclusion built from this telemetry has no production caller (F1).
