# Stage: pay withholding and onboarding ramp

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `settleWorkerPay` `src/farmbench/engine/labor.ts:351`; `verifyTask` `src/farmbench/engine/delegation.ts:226`; `onboardingRampDays` `src/farmbench/engine/labour-ramp.ts:54`. |
| Reachable | yes | Night pay run `labor-system.ts:927-952`; review tool through delegation; ramp factors in `task-assignments.ts:922-936` and `capacity.ts:339`. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Withholding is escrowed from persisted review state; ramp inflates hours and cuts capacity. |
| Observable/recoverable | yes | `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: verify_task` (`labor.ts:382-391`, `labor-system.ts:936-949`). |
| Settled/durable | yes | `withheldPayCents` on the worker seam; released by an `ok` review (`delegation.ts:355-395`). |
| Repeatable/economical | yes | Ramp is keyed to persisted hire stamps and shrinks with elapsed days (`labour-ramp.ts:33-77`). |

## Per-stage trace

- Tool/schema: `verify_task` / delegated review; hiring.
- Registration/availability: `onboardingRampDays` returns 0 only once skill
  ≥ 0.8; otherwise 14 days plus 2 in peak phases (`labour-ramp.ts:54-64`).
- Handler: `verifyTask` sets the task `reviewState` and the worker
  `reviewState` (`delegation.ts:340-381`); a failed critical ticket can only be
  reopened by the owner or an authorised foreman (`:285-339`).
- Engine mutation: `settleWorkerPay` withholds
  `min(accrued, failedCriticalPayCents ?? (reviewFailed ? accrued : 0))`
  (`labor.ts:351-393`); `failedReviewWithholdingCents` prices failed,
  non-`reviewed_ok` tasks by hours × wage (`labor.ts:431-449`).
- Scheduler/Night caller: Night pay run passes `failedPayCents` and posts the
  notice (`labor-system.ts:927-952`).
- Onboarding: `onboardingHoursFactorForWorker` returns 1.25 while ramping
  (`labour-ramp.ts:87-95`); `planChore` multiplies effective hours by it
  (`task-assignments.ts:923-936`) and capacity divides by it
  (`capacity.ts:339`), so a new hand is slower in both the work and the
  capacity budget.
- Persisted state/invariants: `assertWithholdingReconciled` forbids a wage hold
  with no unreviewed failed task (`labor.ts:403-428`).
- Observation/alert: withholding notice names the remedy tool.
- Ledger/NAV: withheld pay stays out of `wagesPayable`; released on an `ok`
  review (`delegation.ts:390-394`).
- Source symbol file:line: `labor.ts:351-449`; `delegation.ts:226-417`;
  `labour-ramp.ts:54-95`; `labor-system.ts:927-952`.
- Evidence class: source-verified.

## Conclusion

Skipping critical review leaves the pay escrowed, and the ramp is applied to
real task performance and capacity. A day-one hire is not fully productive.
Fully functional.
