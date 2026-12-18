# Stage 2 — Delegation night

**Question:** does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## What works (source-verified)

- **Fail-closed rule is in the named symbol.** `src/farmbench/engine/delegation.ts#advanceDelegationNight`
  (`:580-657`): standing duties advance (`:584`), settled history is retired but failed-unreviewed
  tickets are retained via `task-assignments.ts#taskAssignmentRetirable` (`:731-744`), and each
  overdue task (`:600-603`) is classified with `TASK_KIND_SPECS[kind].critical` and
  `nightAutoVerify` (`:605-606`). A critical task with `reviewState === undefined` and no valid
  auto-verification becomes `status: 'failed'` (`:607-613`).
- **The failure is recorded, not silent.** Each new `failed` task gets a verification outcome with
  `finding: 'ISSUE_FOUND'`, `reasons: ['unreviewed_critical']`, `reworkHours: 1`, source
  `'delegation'` (`delegation.ts:632-644`). Auto-verified critical work instead records
  `delegated_review:auto` (`:645-653`).
- **Auto-verification is itself fail-closed-gated.** `delegation.ts#nightAutoVerify` (`:474-492`)
  requires a manager seam with `autoVerify === true`, an employed/available supervisor
  (`canSupervise`, `supervisorAvailable`), and `taskReviewScore >= reviewThreshold`; an owner-managed
  task can never auto-verify (`:481`). The published foreman floor and policy writer are
  `worker-performance.ts#setAutonomyPolicy` (`:198-240`) and `TASK_KIND_SPECS`.
- **Live caller chain is real.** `src/farmbench/engine/labor-system.ts#createLaborSystem` calls
  `advanceDelegationNight(state, seed)` at `:647-650` on Night with the comment *"Delegation must
  close overdue critical tasks before payroll settles"*, and `runNightDomainPasses` calls it again
  at `:528` only when `delegationAdvanced === false`. The hired-labour Night path therefore closes
  the tickets before `failedReviewWithholdingCents` is computed at `:959-962`.
- **Economic consequence follows.** Newly failed ids are collected at `:651-666` into
  `reviewFailedState`, which is the input to the withholding price.

## Gaps

- The owner-only branch (`state.labour === undefined`) enters `runNightDomainPasses` with
  `delegationAdvanced = isNight = true` (`labor-system.ts:627-637`), so `:528` skips the pass at
  Night, contradicting the comment *"at night still advance every domain pass the hired-labour path
  runs"*. The non-Night branch does call `advanceDelegationNight` (`:636`), so overdue tickets can
  be closed earlier in the same day. **Reachability is nil via the public tool surface:**
  `assign_task` (`tools/registry/labor.ts:1116-1122`) and `verify_task`
  (`tools/registry/delegation.ts:73-74`) both require an employed worker, so an owner-only farm
  cannot create or review task assignments. Latent inconsistency, not an agent-visible defect.

## Fix

- Pass `false` for `delegationAdvanced` in the owner-only Night branch, or rename the parameter
  `delegationAlreadyAdvanced` and set it only where a caller actually advanced it (`:649`).

## Resolved since prior audit

- The prior finding "owner-only branch skips delegation" is **still present** but is now ranked Low
  (was Medium) because the tool surface cannot produce task assignments without a hire.

## Evidence

source-verified (`delegation.ts:580-657,474-492`; `labor-system.ts:528,627-650`;
`task-assignments.ts:731-744`).
