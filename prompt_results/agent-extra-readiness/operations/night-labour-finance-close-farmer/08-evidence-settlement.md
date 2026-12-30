# Evidence and settlement

## Scope

Does a fixed-seed 365-day year show ordered passes and fail-closed review in
the settled ledger and score?

## Method and limitation

`probes/probe-year-fail-closed.seed1.ts` drives the shipped
`createLaborSystem()` + `createFinanceSystem()` systems over the real clock
(`endPhase`, `validate: false`) for 365 daily cycles, seed 1. This is the same
labour → finance Night pipeline the standard tick runs, but it omits climate,
scheduler, agronomy, livestock, machinery, markets and the other systems; the
full standard-system year costs ~5.4 s per tick here (~2 hours for 1460 ticks)
and was not executed. The committed `docs/reference/scripted-year-baseline.json`
was inspected: its driver (`src/farmbench/runner/scripted-day-loop.ts`) never
hires a worker and never calls `assign_task`/`verify_task`/`pay_payroll`, so it
does not exercise this slice.

## Branch A — one unreviewed critical task every morning (fail closed)

`assign_task(scouting_transect, hours: 2)` every morning, never reviewed.

| Observation | Value |
|---|---|
| ledger balanced (`assertLedgerBalanced`) | yes |
| final withheld escrow (`worker.withheldPayCents`) | 467,000c |
| `wagesPayableCents` | 0 |
| failed tickets recorded before the task-ledger cap | 120 |
| final `navCents` (`computeNav`) | 11,755,350c |
| final state hash | `386a88dd…3a55f90603a97323283` |

Every created critical ticket was failed closed at Night and its pay withheld
(exactly once per ticket — 120 holds totalling 467,000c, not a nightly
re-withhold). After 120 unreviewed failures the task ledger bound
(`FOUNDATION_BOUNDS.maxTaskAssignments = 120`) refuses further
`assign_task` calls with a typed validation error that names `verify_task`; the
rejected calls also burn dispatcher round budget and auto-close phases, which
is why the probe's clock ran to tick 1496 rather than 1460.

## Branch B — the same task reviewed ok every morning (payroll settles)

`assign_task` then `verify_task(ok)` every day, no `pay_payroll`.

| Observation | Value |
|---|---|
| ledger balanced | yes |
| `wagesPayableCents` at day 187 | 392,000c |
| `payrollOverdueDays` | 178 |
| `payrollPenaltyAssessedCents` | 12,916,118c |
| `fines` | 16,253,722c |
| terminal state | insolvent at day 187 (`endPhase` stops advancing) |
| final `navCents` | 4,818,484c |

This proves the finance close consumes the labour pass's Night output: the
wage bill grows nightly, the overdue counter ages, and `payrollPenaltyNight`
posts an incremental late-fee posting every Night until the terminal solvency
gate closes the run. It also shows the order is load-bearing — running finance
first would price the penalty on the previous bill (see 07-reorder-probe.md).

## What works

- Over a 365-day fixed-seed loop the ordered labour → finance Night pipeline is
  live: delegation runs first, payroll settles from its output, the finance
  close reads that payroll state and posts late fees incrementally, and the
  ledger stays balanced.
- Fail-closed review is reflected in the settled ledger (withheld escrow) and
  the score (obligation kept, NAV computed).

## What is broken or missing

- **F5 (low, scale):** unreviewed failed tickets never retire, so a full year
  of ignored reviews hits the 120-ticket task ledger cap and blocks new
  `assign_task` calls (see 02-delegation-night.md). The block is observable and
  points at `verify_task`, so it is a capacity bound rather than a silent
  failure, but an agent that ignores reviews for a season will lose the ability
  to delegate.
- **F4 (low):** the year probe could not be run through the standard tick
  without a 2-hour wall time, and no committed golden covers a labour-bearing
  year, so a finance pass reorder would not be caught by a pinned hash.

## Fixes

- F5: expose task-ledger usage in the observation/warnings and/or add a
  `review_backlog` alert escalation as the ledger fills.
- F4: add a pinned golden hash from a seed-1 run with a hired worker and
  overdue payroll (the probes here are the template).

## Status

- Evidence class: `runtime-probed (engine systems)` (365-day labour+finance
  loop); full standard-system year not run (documented limitation)
- Outcome: ordered passes and fail-closed review hold in the settled ledger

