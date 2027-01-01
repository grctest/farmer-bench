# Findings and fixes

Re-derived on 2026-12-29 for
`prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md`.
Evidence classes: `source-verified`, `runtime-probed (dispatcher)`,
`runtime-probed (engine systems)`. Probe outputs are under
[`probes/`](probes/).

The core guarantee of this slice holds: the Night pipeline runs delegation →
payroll → performance → finance in fixed order, unreviewed critical work fails
closed and withholds pay, and the withheld amount stays a scored obligation so
NAV does not silently change. The findings below are the gaps found while
tracing it.

## F1 — Delegation policy projection is always zero (medium)

**Evidence:** `source-verified` + `runtime-probed (dispatcher)`,
`probes/probe-foreman-autonomy-projection.seed1.out`.

`delegationPolicyObservations` (`src/farmbench/engine/delegation.ts:543-582`)
filters pending critical tickets with
`task.day < state.clock.day` (lines 553-561). `advanceDelegationNight`
(`delegation.ts:602-640`) runs inside the Night tick where `state.clock` has
already been advanced by `advancePhase`, so the same ticket is overdue at
`task.day < clock.day + 1`. The preview therefore reports
`pendingCritical: 0 / projectedAutoVerified: 0 / projectedFailsClosed: 0` at
the moment the Night pass is about to fail it (`autoVerify: false`) or
auto-verify it (`autoVerify: true`). The dashboard copy in
`src/_astro/src/components/game/people-desk.tsx:1006-1011` ("No overdue critical
work") is wrong for the same reason.

**Fix:** use one overdue authority for both sites. Export a shared helper, e.g.
in `delegation.ts`:

```ts
export function nightOverdue(task: TaskAssignmentState, clock: SimClock): boolean {
  return task.day < clock.day; // pass receives the post-advance clock
}
```

and call it from `advanceDelegationNight` with the pass's clock, while
`delegationPolicyObservations` evaluates it with `clock.day + 1` (the clock the
next Night tick will see) for same-year tickets. Add a regression test that
assigns a critical ticket and asserts `pendingCritical === 1` before the Night.

## F2 — Documented helper `ownerWorkOutcome` has no live caller (medium)

**Evidence:** `source-verified`. `lat.md/community-welfare.md#Owner work
capacity` cites `src/farmbench/engine/labor.ts#ownerWorkOutcome`. The symbol is
declared at `labor.ts:678` and only re-exported from
`src/farmbench/public/engine.ts:735` and
`src/farmbench/public/engine-operations.ts:61`; tests import it, but no
production module calls it. `dailyLaborCycle`, `NIGHT_FATIGUE_RECOVERY_POINTS`
and `OWNER_OPERATOR_BANDS` in the same section do have live callers in
`labor-system.ts`, so the documented owner-capacity seam is half-wired.

**Fix:** either wire `ownerWorkOutcome` into the owner-hours read
(`ownerStatusPayload` / the observation's owner block) so the worked-hours band
the docs describe is actually applied, or remove the citation from
`lat.md/community-welfare.md` and the public re-exports if it is intentionally
advisory. Prefer the first: `ownerWorkOutcome` returns the same band the 12 h
owner cap enforces.

## F3 — The Night-pass order is not observable through any tool (low)

**Evidence:** `source-verified`: no tool description or observation field
publishes the ordered pass list (`rg` for pass order in
`src/farmbench/tools/registry/*.ts` and `src/farmbench/engine/observe*.ts`
finds none). `lat.md/finance.md#Night settlement` and
`lat.md/finance-night.md` describe the order, but the agent has no read surface
for it and no per-pass settlement report; it can only infer from postings.

**Fix:** export an ordered pass descriptor from `finance-system.ts` and
`labor-system.ts` and publish it read-only in `get_observation` (e.g.
`nightPassOrder`), or add a `get_night_settlement_plan` tool built from the
same arrays the composers iterate.

## F4 — Interior finance/pass order has no runtime assertion (low)

**Evidence:** `source-verified` + `runtime-probed (engine systems)`,
`probes/probe-reorder-pass-order.seed1.out`.

`runTick` → `validateSystemOrder` (`src/farmbench/engine/tick.ts:149`) throws on
a swapped system order (`runTick([finance, labor])` throws as expected). But the
~27-pass order inside `createFinanceSystem` (`finance-system.ts:150-191`) and
the ~20-pass order inside `runNightDomainPasses` are plain statement order.
Swapping labour → finance inside one Night changes
`payrollPenaltyAssessedCents` from 2326 to 1374 and cash by 952c with no
assertion. The no-op golden (`tests/golden/canary-hashes.ts`) has no labour
seam, so it cannot catch a reorder of `payrollPenaltyNight`.

**Fix:** make `createFinanceSystem` and `runNightDomainPasses` iterate an
exported ordered array (e.g. `FINANCE_NIGHT_PASSES: readonly {id, run}[]`) and
assert its id order in a unit test; add a seed-1 golden hash from a run with a
hired worker and an overdue wage bill.

## F5 — Unreviewed failures fill the task ledger and block new assignments (low)

**Evidence:** `runtime-probed (engine systems)`,
`probes/probe-year-fail-closed.seed1.out`.

`taskAssignmentRetirable` (`src/farmbench/engine/task-assignments.ts:733-748`)
refuses to retire `failed` tickets without `reviewState === 'reviewed_ok'`, and
the retention limit is `floor(maxTaskAssignments * 2 / 3)` = 80 while the hard
cap is `FOUNDATION_BOUNDS.maxTaskAssignments` = 120. After 120 unreviewed
failures `appendTaskAssignment` throws
`task assignment bound exceeded (120); completed tickets retire at Night, or
review them with verify_task`, so a season-long agent that never reviews loses
delegation. The failure is observable (typed error + backlog alert) rather than
silent.

**Fix:** keep the retention rule (the escrow invariant depends on the ticket)
but publish ledger pressure in `get_task_queue`/observation (e.g.
`taskLedger: { used, limit }`) and raise the backlog alert severity as
`used/limit` approaches 1.

## F6 — `payrollPenaltyNight` docstring slot is off by one (low)

**Evidence:** `source-verified`:
`src/farmbench/engine/finance/payroll-night.ts:5` says "runs sixth in the Night
order"; in `createFinanceSystem` it is the fifth pass
(`communityComplaintsNight`, `financialLifecyclesNight`, `structuresWearNight`,
`insuranceBillingNight`, `payrollPenaltyNight`) at `finance-system.ts:161`.

**Fix:** correct the docstring, or derive it from the exported pass array (F4).

## Severity summary

| ID | Severity | Stage | Type |
|---|---|---|---|
| F1 | medium | 01/02/06 | correctness of projection |
| F2 | medium | 01 | dead documented helper |
| F3 | low | 01/07 | observability |
| F4 | low | 03/04/07/08 | ordering guardrail |
| F5 | low | 02/08 | capacity bound |
| F6 | low | 04 | doc accuracy |


## Implementation status

Implemented and verified on 2026-12-31 against the current tree. Every finding
below is now enforced in code and covered by a targeted regression test or a
re-run probe.

### F1 — Delegation policy projection is always zero (medium) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/delegation.ts` — new shared `nightOverdue(task, passClock)`
    and `nextNightPassClock(clock)`; `delegationPolicyObservations` now projects
    against the post-advance clock the Night pass observes; `advanceDelegationNight`
    calls the same `nightOverdue` authority.
- **Test / probe evidence:**
  - `tests/unit/engine/delegation-policy-projection.test.ts` — new test
    `a same-day critical ticket projects as pending for tonight` asserts
    `pendingCritical: 1 / projectedFailsClosed: 1` for a same-day ticket, that the
    Night pass then fails it, and that it drops out of the projection afterwards.
  - Re-ran `probes/probe-foreman-autonomy-projection.seed1.ts`: `before` now shows
    `pendingCritical: 1`, `projectedAutoVerified: 0/1`, `projectedFailsClosed: 1/0`
    for the `autoVerify` false/true branches, matching the settled outcome.
- **Intentional behavior change:** the preview now reports tonight's overdue
  tickets including tickets assigned earlier the same day (matching the Night
  pass), which is what the dashboard copy and the agent need.

### F2 — Documented helper `ownerWorkOutcome` has no live caller (medium) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/wellbeing-system.ts` — `ownerStatusPayload` now calls
    `ownerWorkOutcome(workedHoursToday)` and publishes `ownerWorkCostCents` on the
    owner readout (observation owner block and `get_owner_status`).
- **Test / probe evidence:**
  - `tests/unit/engine/night-labour-finance-close-regressions.test.ts` — test
    `F2: the observation owner block records the published owner work outcome`
    asserts the owner readout reports the worked hours and the zero owner-work
    cost.
  - `ownerWorkOutcome` now has a live production caller (`wellbeing-system.ts`),
    which is itself reached by `observe.ts` (`buildObservation`) and the
    `get_owner_status` tool.
- **Intentional behavior change:** none beyond publishing the zero-cost owner work
  outcome field.

### F3 — The Night-pass order is not observable through any tool (low) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/finance-system.ts` — exported `FINANCE_NIGHT_PASS_IDS`.
  - `src/farmbench/engine/labor-system.ts` — exported `LABOR_NIGHT_PASS_IDS`.
  - `src/farmbench/engine/observe.ts` — `Observation.nightPassOrder` publishes
    `{ labor, finance }` read-only in `get_observation`.
- **Test / probe evidence:**
  - `tests/unit/engine/night-pass-order.test.ts` — asserts the observation
    `nightPassOrder.labor/finance` equal the exported pass-id arrays.

### F4 — Interior finance/pass order has no runtime assertion (low) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/finance-system.ts` — introduced
    `FinanceNightPass`/`FinanceNightPassContext`, `FINANCE_NIGHT_PASSES`, and
    `financeNightPasses(patronageSettlesTonight)`; `createFinanceSystem` now
    iterates the exported ordered pass list instead of statement order. Day 365
    still moves the tax audit after patronage.
  - `src/farmbench/engine/labor-system.ts` — introduced
    `LaborNightPass`/`LaborNightPassContext` and `LABOR_NIGHT_PASSES`;
    `runNightDomainPasses` now iterates the exported ordered pass list.
- **Test / probe evidence:**
  - `tests/unit/engine/night-pass-order.test.ts` — pins the exact finance and
    labour pass-id order, asserts delegation precedes worker performance, and
    asserts the day-365 tax-audit move.
  - Re-ran refreshed reorder probe
    `probes/probe-reorder-pass-order.seed1.v2.ts` (the original used the pre-guard
    `endPhase` call): swapped system set still throws
    `tick systems must follow canonical order; labor is out of order`, and within a
    Night canonical labour→finance prices `payrollPenaltyAssessedCents: 1653`
    versus `929` for finance→labour (cash difference 724c).
- **Stale artifact note:** `tests/golden/noop-run.test.ts` already fails at
  `createRun` because the committed catalog hash no longer matches the current
  catalog (`f213f8c1...` vs `1f0f4ef5...`) — this is independent of this change.
  No golden/reference artifacts were regenerated.
- **Intentional behavior change:** none; the pass sequence is identical, only
  extracted to an exported ordered list.

### F5 — Unreviewed failures fill the task ledger and block new assignments (low) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/observe.ts` — `Observation.taskLedger` publishes
    `{ used, limit, remaining }` from `FOUNDATION_BOUNDS.maxTaskAssignments`.
  - `src/farmbench/engine/observe-views.ts` — `crew:review_backlog` alert severity
    escalates to `high` at the retention limit (80) and `critical` at the hard cap
    (120).
  - `src/farmbench/tools/registry/delegation.ts` — `get_task_queue` now returns
    `taskLedger` (`used`, `limit`, `remaining`).
- **Test / probe evidence:**
  - `tests/unit/engine/night-labour-finance-close-regressions.test.ts` — test
    `F5: the observation publishes task-ledger pressure and escalates the review
    alert` asserts `taskLedger` and the medium/high/critical severities at 5/80/120
    tickets.

### F6 — `payrollPenaltyNight` docstring slot is off by one (low) — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/finance/payroll-night.ts` — docstring now states it runs
    immediately after `insuranceBillingNight` and before `insuranceSettlementNight`
    in `FINANCE_NIGHT_PASSES`, matching the pinned pass order.

### Additional correctness fix — `get_worker_performance.reviewWithheldCents` (same scope)

- **Files / symbols changed:** `src/farmbench/tools/registry/labor-performance.ts`
  — the readout now reports `Math.max(failedReviewWithholdingCents(state, worker),
  worker.withheldPayCents ?? 0)` so task-staged critical escrow (which the Night
  settlement helper intentionally excludes from accrual pricing) is still visible
  to the agent.
- **Evidence:** re-ran `probes/probe-fail-closed-review.seed1.ts`; after a failed
  critical ticket `get_worker_performance.reviewWithheldCents` is `4000` again,
  matching `worker.withheldPayCents`.
