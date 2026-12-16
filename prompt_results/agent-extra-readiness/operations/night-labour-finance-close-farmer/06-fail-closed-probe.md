# Stage 6 — Fail-closed probe

Question: inject unreviewed critical delegation; does payroll/scoring block rather than silently change?

## What works

- **source-verified** an overdue critical task with no review state is marked `failed` at Night
  (delegation.ts:600-617), which both (a) blocks the task from counting as done and
  (b) triggers wage withholding via `failedReviewWithholdingCents` (labor.ts:469-487).
- **source-verified** the withholding notice names the worker, the cents withheld and the
  enabling tool (labor.ts:422-431), and `withheldPayCents` is persisted, so the effect is
  observable, not advisory.
- **source-verified** the worker's `reviewState` can also force full-accrual withholding in
  `settleWorkerPay` (`reviewFailed`), an independent fail-closed path.

## Gaps

- Scoring is not directly blocked by an unreviewed critical task: the penalty is withheld wages (an economic consequence), not a score gate. Whether that satisfies "fail closed" is a policy question; the prompt's expectation of "payroll/scoring block" is only half met.
- The owner-only branch skips delegation (stage 2), so the probe on an owner-only farm does not fail closed.

## Fix

- Document the intended consequence (withheld wages, failed task) and, if scoring should also be gated, add the failed task to the score's labour-quality input; fix the owner-only branch.
