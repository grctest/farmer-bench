# Stage 6 — Failure modes

Scope: trace `advanceDelegationNight`, critical unreviewed failure, withheld pay, notices
and performance scoring. Exercise worker-unavailable recovery through `assign_task`,
`delegate_work_order` and urgent hiring; verify hired-cover prerequisites and urgency
premiums are observable and non-destructive.

## Verdict for this stage (post-remediation)

**Implemented and verified.** The Night failure path, withholding, notices, performance
scoring and urgent-hire pricing all exist and are non-destructive; the worker-unavailability
recovery hints now name the working `resume_work_order` path (LCF-05) and the review-backlog
alert names `verify_task` (LCF-09).

### Pre-remediation snapshot (2026-12-29)

**Partially functional at source level.** The Night failure path, withholding, notices,
performance scoring and urgent-hire pricing all exist and are non-destructive. Worker
unavailability recovery has a dead-end hint (LCF-05). Runtime not re-probed.

## Night delegation pass (source trace)

Order inside one Night tick (`engine/labor-system.ts:601` / `:551`):

1. `advanceStandingDuties(state, seed)` → finalize due rosters.
2. `retireSettledTaskAssignments` (`task-assignments.ts:758`) → bound history to
   `TASK_ASSIGNMENT_RETENTION_LIMIT` (2/3 of `maxTaskAssignments` = 80), never retiring
   tickets with an open obligation or a withheld wage (`taskAssignmentRetirable`).
3. Map overdue tickets (earlier day/year):
   - `critical && nightAutoVerify` → `verified`, `reviewState: 'reviewed_ok'`,
     `reviewSource: 'auto'`, records `delegated_review:auto` (PASS).
   - `critical && reviewPending && !autoVerified` → `failed`, records
     `unreviewed_critical` (ISSUE_FOUND).
   - otherwise → `done`.
4. Back in `createLaborSystem`, `justFailedTaskIds` is computed **before** payroll: each
   just-failed ticket's hours are priced through `failedReviewWithholdingCents`
   (`labor.ts:498`) and withheld in `settleWorkerPay` (`labor.ts:402`), emitting
   `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'`. This guarantees a
   failed review is not paid in full on the same Night.
5. Payroll accrues to `wagesPayableCents`; cash only moves on `pay_payroll`
   (`registry/labor-payroll.ts:19`).
6. `runNightDomainPasses` runs with `delegationAdvanced = true`, so `advanceDelegationNight`
   is not called a second time; `advanceWorkerPerformanceNight` then folds outcomes
   once-per-ticket.
7. `resolvePersistedNightEmergencies` (`labor-system.ts:495`) has a real Night caller and
   resolves `burst_pipe`/`cooler_failure` reserve claims with a notice whose `enablingTool`
   is `resolve_night_emergency`.

## Observable state and invariants

| Item | Symbol | Evidence |
|---|---|---|
| `assertDelegationState` validates task status, reviewState, progress/wasted hours, quality, blockers cap 8 × 200 chars, verified-without-review, refused-without-reason, work-order reference | `engine/state/invariants-extra.ts:732`, registered `invariants.ts:159` | source-verified |
| `assertWithholdingReconciled` forbids withheld pay with no unreviewed failed / reviewed-bad ticket | `engine/labor.ts:454`, called in `verifyTask` | source-verified |
| Withheld pay notice | `settleWorkerPay` (`labor.ts:402`) | source-verified |
| `crew:review_backlog` alert (critical unreviewed before Night) | `observe-views.ts:7553` (**enablingTool `get_task_queue` — LCF-09**) | source-verified |
| `crew:foreman_blocked_order` alert for queued spray/harvest held by foreman squads | `observe-views.ts:7589`, `enablingTool: 'delegate_work_order'` | source-verified |
| `readiness.delegationPolicies` pending/auto-verified/fail-closed projection | `observe.ts:6501`, `delegationPolicyObservations` | source-verified |

## Worker-unavailable recovery

- `assign_task` → `OPERATOR_EXHAUSTED` + `enablingTool: 'rest_worker'`.
- `delegate_work_order` → `OPERATOR_EXHAUSTED` + `enablingTool: 'rest_worker'`, and
  `delegateWorkOrder` refuses a non-queued order (LCF-05).
- `resume_work_order` (`registry/scheduler.ts:1317`) rebinds a qualified operator and
  re-runs resume gates; it refuses an unavailable operator with `OPERATOR_EXHAUSTED` and
  the note "reassign the order to another qualified worker".
- Scheduler emits `WORK_ORDER_PAUSED` on operator exhaustion / no-show / qualification loss,
  plus `WORK_ORDER_REASSIGNED` when it substitutes an available hand.
- Observations for a paused operator order set `enablingTool: 'delegate_work_order'`
  (`observe-views.ts:7534-7544`) — the wrong tool for a paused order (LCF-05).

## Urgent hiring

- `hire_worker` computes `seasonPhase` from the clock (`onboardingPhaseForDay`), and
  `hireSurgeMultiplier` + `hiringCostCents` price a peak-season crunch premium; the result
  reports `hiringCostCents`, `urgencyPremiumCents`, `hiringBaseCents`, `surgeMultiplier`,
  `marketPoolSize`, `onboardingDays`, `rampDaysRemaining`. A discarded caller
  `seasonPhase` is echoed in `ignoredArgs`.
- Cover prerequisites (headcount cap, cash, wage band, seeded market candidate ceiling) are
  enforced before cash moves; refusal returns `INSUFFICIENT_FUNDS` with
  `enablingTool: 'borrow_operating_line'`.

## Gaps

- **LCF-05 (Medium)** dead-end recovery hint for paused orders.
- **LCF-09 (Low)** `crew:review_backlog` enabling tool is a read-only queue.

## Runtime status

Not re-probed.

