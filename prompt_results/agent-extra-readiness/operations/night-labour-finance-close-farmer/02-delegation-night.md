# Stage 2 — Delegation night

Question: does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## What works

- **source-verified** `engine/delegation.ts#advanceDelegationNight` (:580-657) advances standing
  duties, retires settled history, and for each overdue task that is not verified/failed:
  a critical task without a review state (and not auto-verified) becomes `status: 'failed'`;
  a reviewed/auto-verified one becomes `verified`/`done`.
- **source-verified** each failed task records a verification outcome with
  `finding: 'ISSUE_FOUND'`, `reasons: ['unreviewed_critical']` and rework hours (:632-644).
- **source-verified** the live caller in the hired-labour Night path is
  `labor-system.ts:528` inside `runNightDomainPasses`, preceded by an explicit call at
  `:646-662` whose comment states delegation must close overdue critical tasks before payroll.
- **source-verified** the resulting `failed` tasks feed `failedReviewWithholdingCents`
  (labor.ts:469-487), i.e. the failure has an economic consequence.

## Gaps

- In the owner-only branch (`state.labour === undefined`) `runNightDomainPasses` is called with
  `delegationAdvanced = isNight` (`labor-system.ts:630-637`), so at Night the delegation pass is
  skipped even though the comment claims it "still advance[s] every domain pass the hired-labour
  path runs". Owner task assignments therefore never fail closed at Night.

## Fix

- Pass `false` in the owner-only branch so delegation runs, or make the parameter
  `delegationAlreadyAdvanced` explicit and set it only where the caller really advanced it.
