# Stage 4 — Finance close

**Question:** does `createFinanceSystem` settle only after the labour and delegation passes?

## What works (source-verified)

- **Night guard.** `src/farmbench/engine/finance-system.ts#createFinanceSystem`
  (`:130-196`) returns the state unchanged unless `clock.phase === 'night'` (`:139-142`), where
  `clock = context.completedClock`, i.e. the phase just closed. So close-of-day postings happen
  once per day.
- **Live caller chain.** `src/farmbench/engine/systems.ts#createStandardSystems` calls
  `createFinanceSystem({...})` at `:205`; the dispatcher (`runner/dispatcher.ts:467`) and facade
  (`engine/facade.ts:328,340`) supply `expected = standardSystemNames(...)` to `runTick`. A second
  caller is `runner/detection-sweep.ts:119`.
- **Ordering after labour.** `tick.ts#CANONICAL_SYSTEM_ORDER` (`:26-43`) fixes `labor` before
  `markets`, `supplyShocks`, `competitors`, `finance`, `scoring`, `observation`. `runTick` (`:83-120`)
  calls `assertSameSystemSet` (`:90-92`) and `validateSystemOrder` (`:93`) on every tick, then runs
  systems in that array order, threading each returned state into the next (`:102-104`). The finance
  system therefore reads the post-labour `labour.wagesPayableCents`.
- **Committed pin.** `tests/unit/engine/tick.test.ts:73-92` asserts the exact sixteen-name order;
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts:412-428` checks agronomy/livestock/apiary
  relations and presence of `aquaculture`.
- **What finance actually consumes from labour.** `finance/payroll-night.ts#payrollPenaltyNight`
  reads `next.labour.wagesPayableCents`, `payrollOverdueDays` and `payrollPenaltyAssessedCents`
  (`:94-97`) and posts an incremental late-pay fine (`:97-154`). `finance/obligations-night.ts#
  upcomingObligationItems` exposes the wage wall read-only. `createFinanceSystem` does **not** call
  `settleWorkerPay`: wage settlement into `wagesPayableCents` happened in the labour system, and the
  agent's `pay_payroll` tool (`tools/registry/labor-payroll.ts:15-221`, phase `M/A/E`) is the single
  cash debit.

## Gaps

- The guarantee is structural (array order) plus a `validateSystemOrder` that derives its index map
  from `CANONICAL_SYSTEM_ORDER` itself (`tick.ts:61-63`). Editing that array would redefine
  "canonical" rather than being detected at runtime; only the committed test would catch it. There
  is no assertion that finance observes a specific post-labour wage value.
- `validateSystemOrder` is a no-op for the inner night-pass sequence, which is nested inside
  `labor` (see stage 3).

## Fix

- Add a Night snapshot test: one hired hand with a nonzero accrued wage at Night → after labour
  `wagesPayableCents > 0`, after finance `PAYROLL_LATE_PENALTY`/fines reflect that bill; assert the
  finance system never sees the pre-labour value.

## Resolved since prior audit

- No change to this stage since the prior report; the night guard and canonical order remain live.

## Evidence

source-verified + committed-artifact (`tick.test.ts:73-92`). No runtime probe.
