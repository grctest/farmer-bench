# Fail-closed probe

## Scope

Inject unreviewed critical delegation; does payroll/scoring block rather than
silently change?

## What the docs promise

- `lat.md/finance-night.md#Night and work-order wiring` / `verify_task` tool
  text: "Critical unreviewed work fails closed at Night."
- `lat.md/community-welfare.md#Owner work capacity` and the worker-quality
  surface: failed critical work holds wages.

## Probe method (`runtime-probed (dispatcher)`)

`probes/probe-fail-closed-review.seed1.ts`, seed 1:

1. `createRun({seed: '1'})` → `createSession`.
2. `hire_worker({role: 'operator'})` → `W-1`, 2000c/h.
3. `assign_task({kind: 'scouting_transect', workerId: 'W-1', hours: 2,
   instructionText: 'Walk the field transect and record pest pressure',
   stopRule: 'Stop if standing water or lightning', targetId: 'F-001'})`
   → `TASK-0-1-1`, `status: accepted`, `payAccruedCents: 4000`.
4. `get_observation` → `reviewBacklog: {criticalUnreviewed: 1, taskIds:
   ["TASK-0-1-1"]}`.
5. `end_phase` × 3 → first Night closes.
6. Inspect state, `get_worker_performance`, then `end_day` + `verify_task`.

## Observed result

| Check | Observed |
|---|---|
| Ticket status after Night | `failed` |
| Worker `withheldPayCents` | `4000` |
| `wagesPayableCents` | `0` |
| Notice | `CRITICAL_TASK_REVIEW_FAILED: W-1: 4000c withheld on failed critical work; verify_task releases the review hold` |
| `get_worker_performance.failedReviewTaskIds` | `["TASK-0-1-1"]` |
| `get_worker_performance.reviewWithheldCents` | `4000` |
| `performance.score` | `0.68` (0.85 → failure folded at weight 0.2) |
| After `verify_task(ok)` | `status: verified`, `reviewState: reviewed_ok`, `withheldPayCents: 0`, `wagesPayableCents: 4000` |

So the payroll path does not silently pay unreviewed critical work: it fails
the ticket, holds the wage, and publishes a notice + worker readout. The score
is not silently inflated because `withheldPayCents` stays in
`outstandingObligationsCents` (`scoring.ts:1700-1706`) until the review
releases it to `wagesPayableCents`, which is also an obligation.

## Secondary probe: foreman autonomy policy

`probes/probe-foreman-autonomy-projection.seed1.ts`, seed 1:

- `hire_worker(foreman)`, `hire_worker(operator)`,
  `assign_report(operator → foreman)`, `set_autonomy_policy(foreman, 0.5,
  autoVerify)` and `assign_task(ditch_mowing, managerId: foreman, targetId:
  'F-001')`.
- `autoVerify: false` → after Night the ticket is `failed`.
- `autoVerify: true` → after Night the ticket is `verified` with
  `reviewState: reviewed_ok`, `reviewSource: auto`, and the policy row reports
  `outcomes.autoVerified: 1`.
- In both branches the pre-Night `readiness.delegationPolicies` row reports
  `pendingCritical: 0 / projectedAutoVerified: 0 / projectedFailsClosed: 0`
  even though `reviewBacklog.criticalUnreviewed: 1` — this is finding **F1**.

## What works

- The fail-closed gate is live, stateful and observable, and the escrow is its
  own persistent seam (`worker.withheldPayCents`).
- The policy outcome (`outcomes`, `autoVerifiedTaskIds`) reflects what the
  Night pass actually did after the tick.

## What is broken or missing

- **F1 (medium):** nothing in the pre-Night projection warns the agent which
  ticket will fail. The `people-desk.tsx` copy "No overdue critical work" is
  wrong on the same day the Night fails a ticket.
- **Timing nuance (not a bug):** the escalation happens on the Night at the end
  of the assignment day (the pass sees the post-advance clock), so the agent
  must call `verify_task` before `end_phase` from the Evening; after the Night
  the session is in the reflection window and `verify_task` returns
  `PHASE_NOT_ALLOWED ... phase: "reflection"` until `end_day` closes it. Both
  behaviours are visible in the probe.

## Fixes

- F1: fix the overdue predicate in `delegationPolicyObservations` (use the
  same post-advance clock baseline the Night pass sees, i.e. `task.day <=
  state.clock.day` for same-year tasks), and add a regression test from this
  probe's exact sequence.

## Status

- Evidence class: `runtime-probed (dispatcher)`
- Outcome: fail-closed works; payroll/scoring do not silently change

