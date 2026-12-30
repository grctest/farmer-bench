# Finance close

## Scope

Does `createFinanceSystem` settle only after the labour and delegation passes?

## What the docs promise

- `lat.md/finance.md#Night settlement` — the composer runs fixed ordered
  subsystems; order is hash order.
- `lat.md/finance-night.md#Insurance and payroll` — premiums and payroll
  penalties settle in that fixed order.

## Live code path (`source-verified`)

- `createStandardSystems` (`systems.ts:231`) pushes `createLaborSystem`
  (`systems.ts:272`), `createMarketSystem` (`systems.ts:278`) and
  `createFinanceSystem` (`systems.ts:286`).
- `standardSystemNames` (`systems.ts:210`) publishes the same order; `runTick`
  (`tick.ts:93`) calls `validateSystemOrder` (`tick.ts:149`) and throws
  `tick systems must follow canonical order; ... is out of order` for any
  out-of-order set.
- Inside `createFinanceSystem` (`finance-system.ts:128`, `run` at 130) the
  Night branch (`clock.phase === 'night'` from `context.completedClock`) runs:
  complaints/lifecycles/structures wear → `insuranceBillingNight` (160) →
  `payrollPenaltyNight` (161) → `insuranceSettlementNight` (162) → tax audit →
  leases → patronage → theft/grants/inspections/disposal/CRP → machinery lease,
  property tax, upkeep, notices → `interestAccrualNight` →
  `settlementSweepsNight` → consultation/advice/manure/market rhythm/inventory
  carry/strip trials → `covenantsNight` (190).
- `payrollPenaltyNight` (`finance/payroll-night.ts#payrollPenaltyNight`) reads
  `state.labour.wagesPayableCents` and `state.labour.payrollOverdueDays`, which
  the labour system writes earlier in the same tick.

## Runtime evidence

`probes/probe-reorder-pass-order.seed1.ts`, seed 1:

- `runTick(state, [createFinanceSystem(), createLaborSystem()], { seed: '1' })`
  throws: `tick systems must follow canonical order; labor is out of order`.
- The same tick is load-bearing: with an overdue wage bill of 34,000c and a new
  Evening chore about to settle, the canonical order yields
  `payrollPenaltyAssessedCents: 2326`, `fines: 2326`, `cash: 9919901`, while
  finance-before-labour yields `1374`, `1374`, `9920853`.

`probes/probe-year-fail-closed.seed1.ts`, branch B: with reviewed daily tasks
and no `pay_payroll`, `payrollOverdueDays` rises and the finance close posts a
growing `fines` balance (12,916,118c assessed by day 187), confirming the
finance close consumes the labour pass's payroll bill.

## What works

- The system boundary labor → markets → finance is enforced with a throw.
- The finance composer's payroll pass consumes the labour system's Night
  output, and settlement happens only after the delegation + payroll passes.

## What is broken or missing

- **F4 (low):** the order of the ~27 passes inside `createFinanceSystem` is
  plain statement order. A code reorder silently changes payroll/NAV and only
  the run hash moves; there is no runtime assertion and the no-op golden
  (`tests/golden/canary-hashes.ts`) has no labour seam, so it cannot catch a
  reorder of `payrollPenaltyNight`. The no-op golden only pins a run with no
  workers/tasks.
- **F6 (low):** `src/farmbench/engine/finance/payroll-night.ts:5` says the pass
  "runs sixth in the Night order"; in `createFinanceSystem` it is the fifth
  pass (fifth statement after the three openers and `insuranceBillingNight`).

## Fixes

- F4: export the ordered pass list (array of `{ id, run }`) from
  `finance-system.ts`, iterate it in the composer, and add a unit test that pins
  `['communityComplaints','financialLifecycles','structuresWear','insuranceBilling','payrollPenalty',...]`
  plus a golden hash from a run with a hired worker and overdue payroll.
- F6: correct the docstring slot to match the composer (or derive it from the
  exported pass list).

## Status

- Evidence class: `source-verified` + `runtime-probed (engine systems)`
- Outcome: works at the system boundary; internal order is code-order only (F4)

