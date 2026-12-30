# Reorder probe

## Scope

Swap the pass order; does payroll or scoring change incorrectly?

## What the docs promise

- `lat.md/finance.md#Night settlement` — "Subsystem order is part of run
  identity, so reordering requires a golden review."
- `lat.md/finance-night.md` — "The composer runs them in one hard-coded order
  because that order is ledger-posting order and therefore run-hash order."

## Probe method (`runtime-probed (engine systems)`)

`probes/probe-reorder-pass-order.seed1.ts`, seed 1:

1. `createRun({seed: '1'})` → `createSession` → `hire_worker(operator)` →
   `assign_task(water_round)` every day for 10 days, driven by
   `endPhase(run, [createLaborSystem(), createFinanceSystem()])` with no
   `pay_payroll`, building an overdue wage bill (34,000c, `payrollOverdueDays:
   2`, `payrollPenaltyAssessedCents: 1374`).
2. Attempt `runTick(state, [createFinanceSystem(), createLaborSystem()])`.
3. Advance to the Evening of the next day, assign one more chore so that Night
   settles new pay, move to Night, then run the tick manually under both orders
   (`labor.run` → `finance.run` vs `finance.run` → `labor.run`) using the same
   `completedClock`.

## Observed result

- `runTick([finance, labor])` throws:
  `tick systems must follow canonical order; labor is out of order` — the
  coarse system order is enforced.
- Within the Night, the fixed `labor → finance` order is load-bearing:

| Order | `wagesPayableCents` | `payrollOverdueDays` | `payrollPenaltyAssessedCents` | `fines` | `cash` |
|---|---:|---:|---:|---:|---:|
| canonical `labor → finance` | 38000 | 3 | 2326 | 2326 | 9919901 |
| swapped `finance → labor` | 38000 | 3 | 1374 | 1374 | 9920853 |

The swapped order prices the necessary late penalty on the previous 34,000c
bill and misses the 4,000c wage settlement the labour pass adds that Night; the
penalty assessed is 952c lower and cash 952c higher.

## What works

- The coarse, canonical system order is validated and swapped tick-system sets
  throw rather than silently diverge.
- The labour-before-finance relationship that makes the payroll penalty see the
  complete wage bill is real and measurable.

## What is broken or missing

- **F4 (low):** the ~27-pass order inside `createFinanceSystem` is plain
  statement order and has no runtime assertion. Reordering two finance passes is
  a silent behaviour change that only moves the run hash. The no-op golden run
  has no workers or payroll, so it cannot detect a reorder of
  `payrollPenaltyNight`; there is no golden pinned from a run with a labour seam.
- **F3 (low):** the agent cannot observe which of the two orders ran, nor ask
  for a pass-level settlement report.

## Fixes

- F4: extract the finance Night passes into an ordered descriptor array in
  `finance-system.ts` and assert the order in a test; add a seed-1 golden hash
  for a hired-worker, overdue-payroll run so a reorder changes a pinned hash.
- F3: publish the ordered pass list read-only from `get_observation` (see
  01-orientation.md).

## Status

- Evidence class: `runtime-probed (engine systems)`
- Outcome: order is enforced at the system boundary and demonstrably
  load-bearing; interior finance order is unguarded (F4)

