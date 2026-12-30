# Delegation night

## Scope

Does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## What the docs promise

`lat.md/finance-night.md#Night and work-order wiring` and
`lat.md/finance-night.md#Settlement trust boundaries` say the Night chain runs
delegation before payroll, and `lat.md/community-welfare.md#Owner work capacity`
points at `delegateWorkOrder` for reassigning queued work. The tool description
for `verify_task` says "Critical unreviewed work fails closed at Night".

## Live code path (`source-verified`)

- Entry: `createStandardSystems` (`src/farmbench/engine/systems.ts:231`) →
  `createLaborSystem` → `createLaborSystem.run` (`labor-system.ts:601`).
- Hired-labour Night: `advanceDelegationNight(state, seed)` is called at
  `src/farmbench/engine/labor-system.ts:686` **before** the worker pay loop
  (`settleWorkerPay` at line 1000).
- Owner-only Night: `runNightDomainPasses` (`labor-system.ts:551`) calls
  `advanceDelegationNight` at line 560, then `advanceWorkerPerformanceNight` at
  line 562.
- Implementation: `src/farmbench/engine/delegation.ts#advanceDelegationNight`
  (line 602) maps every non-terminal ticket whose `day` is behind the tick's
  `state.clock.day`; a critical ticket with `reviewPending(task)` that
  `nightAutoVerify` (`delegation.ts:496`) refuses becomes `status: 'failed'`;
  non-critical tickets become `'done'`.
- The pass records a `calibration_check` verification outcome with reason
  `unreviewed_critical` (`delegation.ts:655-668`).

## Runtime evidence

`probes/probe-fail-closed-review.seed1.ts`, seed 1 dispatcher:

- `hire_worker` → `W-1` (wage 2000c/h); `assign_task(scouting_transect,
  hours: 2)` → `TASK-0-1-1`, `payAccruedCents = 4000`, status `accepted`.
- After the first Night (`end_phase` × 3): task `status: 'failed'`,
  `worker.withheldPayCents = 4000`, `wagesPayableCents = 0`, and a notice
  `CRITICAL_TASK_REVIEW_FAILED: W-1: 4000c withheld on failed critical work;
  verify_task releases the review hold`.
- `get_worker_performance` then reports `failedReviewTaskIds:
  ["TASK-0-1-1"]` and `reviewWithheldCents: 4000`.

`probes/probe-foreman-autonomy-projection.seed1.ts`, seed 1 dispatcher:

- Foreman-managed critical ticket `ditch_mowing` (the only critical kind on
  `FOREMAN_TASK_ALLOWLIST`) is failed at Night when `autoVerify: false` and
  auto-verified (`reviewState: reviewed_ok`, `reviewSource: auto`) when
  `autoVerify: true`, `reviewThreshold: 0.5`.

## What works

- Unreviewed critical work is actually failed closed at Night and the wage for
  the ticket is actually withheld.
- The failure is observable: task status, notice, worker escrow, performance
  readout and the review-backlog alert all agree.
- The foreman auto-verify path (`nightAutoVerify`) is reachable through
  `set_autonomy_policy` + `assign_task(ditch_mowing, managerId: foreman)`.

## What is broken or missing

- **F1 (medium):** the projection (`delegationPolicyObservations`) says
  `pendingCritical: 0` immediately before the pass fails/auto-verifies the
  ticket. The `nightAutoVerify` helper itself is shared, but the projection's
  overdue gate is measured from a different clock (`state.clock.day` during the
  day vs. the post-advance clock the pass sees).
- **F5 (low):** failed-unreviewed tickets are explicitly non-retirable
  (`taskAssignmentRetirable`, `task-assignments.ts:733-748`), so unreviewed
  critical work fills the 120-ticket task ledger. In the 365-day probe the
  121st `assign_task` throws `task assignment bound exceeded (120); ... review
  them with verify_task`.

## Fixes

- F1: use one overdue authority for both sites (e.g. export
  `nightOverdue(task, clock)` and call it with the post-advance clock from the
  pass and `clock.day + 1` from the projection), then add a test that a
  same-day critical ticket projects `pendingCritical: 1`.
- F5: keep the fail-closed retention, but surface ledger pressure earlier — add
  a `taskLedgerUsed`/`taskLedgerLimit` field to the observation and make
  `get_task_queue` report the remaining slots so the agent sees the wall before
  `assign_task` refuses.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`
- Outcome: works (fail-closed live and observable); F1 projection mismatch,
  F5 task-ledger wall

