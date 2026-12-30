# Orientation

## Scope

Does the agent see the Night-pass order, delegation review state and payroll
inputs?

## What the docs promise

- `lat.md/finance.md#Night settlement` — the composer runs a fixed sequence of
  passes; subsystem order is part of run identity.
- `lat.md/finance-night.md#Insurance and payroll` — payroll and insurance bill
  nightly; late payroll compounds.
- `lat.md/community-welfare.md#Owner work capacity` — owner work limits, hired
  whole-day fatigue cycle, delegate/reassign paths.

## What the agent can actually see (`source-verified`)

| Item | Surface | Works? |
|---|---|---|
| Delegation review state | `get_task_queue` (`tools/registry/delegation.ts:115`) returns ticket `status`, `reviewState`, `reviewSource`; `get_observation` returns `reviewBacklog.criticalUnreviewed` + `taskIds` (type at `observe.ts:4759`, built at `observe.ts:6511`, source `observe-views.ts:7037`) | yes |
| Review backlog alert | `get_observation` alerts include `crew:review_backlog` ("N critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night", `observe-views.ts:7553-7562`) | yes |
| Foreman policy projection | `get_observation` → `readiness.delegationPolicies` (`observe.ts:6501`) with `pendingCritical`, `projectedAutoVerified`, `projectedFailsClosed` | **inert — see F1** |
| Withheld pay | worker observation `withheldPayCents`, `withheldReason`, `withheldTaskId`, `withheldReleaseTool` (`observe-alerts.ts:5440-5471`); `get_worker_performance` returns `failedReviewTaskIds`, `reviewWithheldCents`, `delegationQuality` | yes |
| Payroll bill | `get_upcoming_obligations` / `observation.cashFlow` via `upcomingObligationItems` (includes `wagesPayableCents`); a Night `PAYROLL_NOW` notice when the bill is unpaid; `payrollOverdueDays` on the crew observation | yes |
| Night-pass order | **no tool, no observation field, no notice** documents the ordered pass list | **missing — see F3** |
| Per-pass settlement report | **no dedicated report**; the agent reads ledger postings/notices via `get_financial_report`, `get_balance_sheet`, `get_cash_flow_statement` | partial |

## Runtime evidence

`probes/probe-fail-closed-review.seed1.ts` (dispatcher, seed 1):
immediately after `assign_task(scouting_transect)` the observation reports
`reviewBacklog: { criticalUnreviewed: 1, taskIds: ["TASK-0-1-1"] }`.

`probes/probe-foreman-autonomy-projection.seed1.ts` (dispatcher, seed 1):
after `assign_task(ditch_mowing)` under a foreman, the observation reports
`reviewBacklog.criticalUnreviewed: 1` while the same payload's
`readiness.delegationPolicies[0]` reports `pendingCritical: 0` and
`projectedFailsClosed: 0` — and the Night pass then fails (autoVerify false) or
auto-verifies (autoVerify true) that ticket.

## What works

- The agent can see pending critical review work (backlog + alert), the
  resulting withheld escrow, the payroll bill and overdue days.
- `get_delegation_status`, `get_org_chart`, `get_task_queue` all read persisted
  delegation state.

## What is broken or missing

- **F1 (medium):** the foreman policy projection never reflects the ticket the
  Night pass is about to settle. `delegationPolicyObservations`
  (`delegation.ts:543-580`) uses `task.day < state.clock.day`, but the Night
  pass runs against the post-advance clock (`state.clock.day` is already
  tomorrow during the Night tick, `delegation.ts:620-623`). The preview is
  therefore `0` in a live run from the moment the ticket is assigned until it
  has already failed.
- **F3 (low):** the fixed Night pass order is prose only. No read surface
  publishes the order, and no per-pass settlement report exists so the agent
  cannot confirm from a tool that delegation ran before payroll before finance.

## Fixes

- F1: compute the projection from the same clock baseline the pass sees, or
  share one helper — e.g. in `delegationPolicyObservations` replace the overdue
  predicate with `task.day <= state.clock.day` for same-year tickets (since the
  next Night tick sees `clock.day + 1`), and add a test that assigns a critical
  ticket and asserts `pendingCritical === 1`.
- F3: add a read-only `nightPassOrder` (or `get_night_settlement_plan`) to
  `get_observation` sourced from an exported ordered constant in
  `finance-system.ts` and `labor-system.ts` (single source), so the order cannot
  drift from the composer.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`
- Outcome: review state and payroll inputs visible; Night order not exposed;
  policy projection inert (F1)

