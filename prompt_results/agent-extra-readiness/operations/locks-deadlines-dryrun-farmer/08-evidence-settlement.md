# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the protections hold, or is it cosmetic?

## What works

- **committed-artifact** `tests/unit/runner/dry-run-safety.test.ts` proves a dry-run call does
  not mutate farm state.
- **source-verified** the lock is enforced in the single `invokeToolCore` choke point used by
  both direct and batch calls (dispatcher.ts:1140-1165), and the failure key is a canonical hash
  so object-key order cannot evade it.
- **source-verified** deadlines are typed, state-derived observations with stable ids
  (`observe.ts:2071-2095,4308`).

## Gaps

- No committed test drives the three-strike lock and asserts `lockedUntilPhase`/recovery tick, and none asserts that a lock clears at the next phase (`dispatcher.ts:825,1505` clear `lockedCalls`).
- No test asserts that deadlines survive a snapshot/restore or that the observation diff reports them.

## Fix

- Add a dispatcher test: issue the same failing call three times, assert the third is `LIMIT_REACHED` with lock metadata, advance a phase, assert the call is admitted again. Add an observation diff test for a deadline appearing.
