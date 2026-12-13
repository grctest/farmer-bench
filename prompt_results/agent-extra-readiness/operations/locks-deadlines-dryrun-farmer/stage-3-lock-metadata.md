# Stage 3 - Lock metadata

## What the locked call returns

`rejectedToolEnvelope(session, 'LIMIT_REACHED', { tool, reason, lockedUntilPhase: 'next phase', ...phaseLockRecovery(session) })` at `dispatcher.ts:1253-1263` (and the unknown-tool variant at `:1075-1085`). `phaseLockRecovery` (`dispatcher.ts:150-159`) advances a copy of the clock to the next phase (skipping reflection to morning) and returns `clearingPhase` and `expectedRecoveryTick`.

## Is the lock real?

- The lock is checked before the handler (`dispatcher.ts:1250-1266`), keyed by `failureKey = name:canonicalHash(args)` (`:1069`), so argument key order cannot evade it.
- Counts increment on non-ok handler results (`:1612-1617`) and lock at 3 (`:1615-1617`).
- Counts and locks are cleared when the phase actually changes or closes: `end_phase` success (`:1601-1603`), sleep (`:1575-1577`), `end_day`/`advance_one_day` (`:1426-1428`), and round-budget closure (`:804-806`). That makes `lockedUntilPhase: 'next phase'` accurate.
- Batch rollback deliberately keeps strikes monotonic (`runner/session-snapshot.ts:122-134`), so a failed batch cannot erase its lock progress.

## What works

The lock metadata is complete and correct for handler-level failures, and the observation repeats it (`PhaseLockView`).

## What is missing

- Lock metadata is not attached to the horizon `LIMIT_REACHED` (`dispatcher.ts:1334-1346`, `:1384-1396`) - correct, because that is not a phase lock, but the code name is shared.
- Repeated identical `VALIDATION_ERROR` calls never lock (F3), so the agent can burn its round budget on the same malformed call without the documented three-strike protection.
