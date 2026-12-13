# Stage 6 - Failure modes

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Critical unreviewed work does fail closed at Night,
withheld wages are visible and recoverable through `verify_task`, and
reassignment paths are non-destructive with observable premiums. But the
failure produces no push notice, and the withholding recovery can over-hold
(HD-02).

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | Night close | - | `advanceDelegationNight` | overdue tasks -> done/verified/failed | `createLaborSystem` Night | task status | queue | - | `src/farmbench/engine/delegation.ts:429-521` | source-verified |
| Effective | critical fail-closed | - | - | failed when unreviewed and no auto-verify | Night | outcome `unreviewed_critical` | none pushed | withholding | `delegation.ts:454-481, 496-508` | source-verified |
| Effective | auto-verify | - | `taskReviewScore` | verified + reviewed_ok auto | Night | outcome `delegated_review:auto` | - | - | `delegation.ts:463-480, 509-518` | source-verified |
| Settled | withheld pay | - | `settleWorkerPay` | escrow | Night | `withheldPayCents` | `CRITICAL_TASK_REVIEW_FAILED` notice with `verify_task` | wages payable | `engine/labor.ts:364-406`; `labor-system.ts:980-1000` | source-verified |
| Recoverable | owner review | `verify_task` | `verifyTask` | release bounded | - | - | - | wages payable | `delegation.ts:364-404` | source-verified |
| Recoverable | reassign | `assign_task`, `delegate_work_order` | - | new worker | scheduler | task/order | `WORK_ORDER_REASSIGNED` | - | `delegation.ts:686-779`; `scheduler/index.ts:1378-1390` | source-verified |
| Recoverable | urgent hire | `hire_worker` | - | new hand | - | - | `urgencyPremiumCents` + surge | hiring cost | `tools/registry/labor.ts:597-608, 733-743` | source-verified |
| Observable | performance | - | `advanceWorkerPerformanceNight` | EWMA | Night | seam | `get_worker_performance` | - | `worker-performance.ts:270-331` | source-verified |

## Trace

- Night retires settled history, then for every overdue unfinished task
  decides `failed` (critical, unreviewed, not auto-verified), `verified`
  (auto), or `done` (`delegation.ts:437-481`). Each transition records a
  delegation-sourced verification outcome; no notice is emitted
  (`delegation.ts:486-519`).
- Withholding happens in the labour Night snapshot: failed critical payroll is
  held and a `CRITICAL_TASK_REVIEW_FAILED` notice names `verify_task`
  (`labor-system.ts:980-1000`; `labor.ts:364-406`).
- Recovery: an owner review of the failed task with `ok` reopens it and
  releases bounded escrow (`delegation.ts:364-404`). Unavailable hands can be
  replaced through `assign_task`/`delegate_work_order`, and urgent hiring
  publishes the surge and urgency premium (`labor.ts:597-608, 733-743`), all
  without destroying prior state on refusal.

## Findings

- **HD-09 (Medium).** A critical unreviewed Night failure emits no notice or
  alert with an enabling tool; `unreviewed_critical` is only folded into
  telemetry (`delegation.ts:496-508`; `verification.ts:727-742`). The agent
  must poll `get_task_queue`. Fix: emit one deduplicated notice naming
  `verify_task`.
- **HD-02 (Critical, cross-reference).** Recovery can strand pay and throw.
- **HD-10 (Low).** `retireSettledTaskAssignments` bounds retained tasks, so a
  very old failed task can age out of `failedReviewWithholdingCents` while its
  withheld escrow remains; the escrow then has no backing task
  (`task-assignments.ts:759`; `labor.ts:444-462`).
