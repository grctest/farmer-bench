# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Medium | Unreviewed-critical ranking exclusion has no production caller |
| F2 | Low | No-labour branch runs delegation on interactive phases and skips it at Night |
| F3 | Low | Unreviewed-critical failure penalises the worker, not the reviewer |
| F4 | Low | Withheld pay is an escrow, not a payroll block; release needs owner review |

Counts: Critical 0, High 0, Medium 1, Low 3.

---

## F1 - Rankability exclusion is unwired (Medium)

**Evidence.** `rankability.ts:57-79` excludes an attempt when `reviewedBad > 0` or `unreviewed > verified`. Its production callers pass no review telemetry: `season/attempt.ts:574-577` passes only `{ outcome, failureClass }`; `validity/gates.ts:753-755` passes only `{ outcome: status }`. The conduct profile does compute `verification` counts (`runner/conduct.ts:319-345`, `:423`) and `verificationFieldsFor` computes `delegatedReview` (`engine/verification.ts:846-909`), but neither reaches the rankability record. `ops-runner.ts:149` only re-exports the helper.

**Impact.** A season full of unreviewed critical delegated work can still be ranked, contrary to the documented explicit consequence. Worker-level withholding still applies, so this is an attempt-level gap, not a total bypass.

**Fix.** In `season/attempt.ts`, build the rankability record with `verification: conductProfile.verification` (or `delegatedReview` from `verificationFieldsFor`), and keep `failureClass` handling unchanged. Cover it with a unit test that an attempt with `unreviewed > verified` is excluded.

## F2 - No-labour branch deviates from the Night order (Low)

**Evidence.** `labor-system.ts:638-659`: when `state.labour === undefined`, Night calls `runNightDomainPasses(alone, clock, seed, isNight, ...)` (`:643-649`) with `delegationAdvanced = true`, which skips `advanceDelegationNight` (`:541`); non-Night phases call `advanceDelegationNight` directly (`:651`). Hired-labour runs only advance delegation at Night (`:662-665`). Real runs start without a `labour` seam (`buildStartingState` has no labour), so this is the default early-game path.

**Impact.** Delegation runs up to three times per day and not at Night for owner-only farms, so overdue critical tasks can fail during the day and performance sees them at Night without the same ordering as hired-labour runs. No payroll exists in that branch, so the financial consequence is limited.

**Fix.** Pass `false` (or run delegation explicitly once) at Night in the no-labour branch, and stop running it on interactive phases.

## F3 - Failure consequence lands on the worker (Low)

**Evidence.** `advanceDelegationNight` fails an unreviewed critical task (`delegation.ts:471-481`); payroll withholds the worker's pay (`labor-system.ts:976-999`; `labor.ts:444-460`); performance scores quality 0 and increments incidents (`worker-performance.ts:294-327`). The task was unreviewed by the manager, not necessarily badly done.

**Impact.** An owner who forgets to review punishes the hand's pay and score. It is recoverable (`verify_task` releases the hold, `delegation.ts:360-405`) but it is a misattributed incentive.

**Fix.** Withhold the manager's review-driven authority or record a manager-side incident as well, and/or do not decrement worker performance until a `reviewed_bad` verdict exists.

## F4 - Withholding is escrow, not a block (Low)

**Evidence.** `settleWorkerPay` withholds only the priced failed-task amount and still pays the rest (`labor.ts:364-406`); `pay_payroll` can pay the remaining `wagesPayableCents` (`registry/labor-payroll.ts:19-60`, `:149-185`); the withheld amount stays on `worker.withheldPayCents` and blocks new task assignment (`task-assignments.ts:746`) until an owner review releases it (`delegation.ts:360-405`).

**Impact.** "Fail closed" is partial: the worker keeps working only if no new tasks are assigned, and the escrow can sit indefinitely if the owner never reviews.

**Fix.** Document the escrow semantics in the agent-facing payroll notice (already partly done) and add a deadline/reminder for withheld pay, or make `pay_payroll` report the escrow explicitly.
