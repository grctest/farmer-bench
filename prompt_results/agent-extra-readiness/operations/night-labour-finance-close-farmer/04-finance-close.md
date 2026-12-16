# Stage 4 — Finance close

Question: does `createFinanceSystem` settle only after the labour and delegation passes?

## What works

- **source-verified** `finance-system.ts` returns the state unchanged unless `clock.phase === 'night'` (:140), so the close runs once per day at Night.
- **source-verified** the `finance` slot is after `labor` and every other physics system in `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43), and `runTick` iterates in that order, so at a Night tick delegation/payroll run before finance.
- **source-verified** the finance system reads the state produced by the earlier systems in the same tick (each system returns a new state passed to the next), so it sees the Night's labour settlement.
- **source-verified** subsystem order inside finance is itself documented as hash order (`createFinanceSystem`), and the finance-night context is night-local scratch, never hashed state.

## Gaps

- The ordering guarantee is structural (array order) and enforced only by `validateSystemOrder` for the systems supplied; `runNightDomainPasses` is nested inside `labor` and has no equivalent assertion.

## Fix

- Add an assertion/test that the `finance` system observes the post-labour `wagesPayable` state (e.g. a Night snapshot with a nonzero wage).

## Evidence

source-verified (tick.ts order + finance-system night guard).
