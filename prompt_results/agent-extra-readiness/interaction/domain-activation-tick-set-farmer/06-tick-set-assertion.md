# Stage 6 - Tick-set assertion: does `assertSameSystemSet` run on real ticks?

## Design intent

`lat.md/simulation.md#Tick ordering`: when a caller supplies `expected`,
`assertSameSystemSet` demands an exact name match - no subsets, no extras - so a
silent physics divergence throws.

## What the code does (live-caller chain)

1. `src/farmbench/engine/tick.ts:87-120#runTick` calls
   `assertSameSystemSet(systems, expected)` when `expected` is supplied
   (`:94-96`).
2. `assertSameSystemSet` (`tick.ts:127-141`) compares by system name and throws
   `TypeError` on missing or extra systems; `validateSystemOrder` (`:144-163`)
   runs unconditionally afterwards.
3. Session path: `createSession` stores
   `systems: createStandardSystems(systemOptions)` and
   `expectedSystems: standardSystemNames(systemOptions)` from the same options
   (`src/farmbench/runner/dispatcher.ts:445-446`); `advanceSessionPhase` calls
   `endPhase(run, session.systems, session.expectedSystems)`
   (`src/farmbench/runner/phase-advance.ts:116`); `endPhase` forwards them to
   `runTick` (`src/farmbench/engine/facade.ts:344`).
4. `facade.endPhase` also derives `expected` itself from `standardSystemNames`
   when the caller passes no systems (`facade.ts:330-333`).

## What works

The assertion is on the live tick path of every session phase, not just in tests.
The expected list is assembled from the same options object as the systems, so a
catalog/hook mismatch (e.g. competitor hook present in systems but omitted from
expected) would throw at the first tick instead of drifting silently. Unit
coverage exists (`tests/unit/engine/tick-completeness.test.ts`,
`tests/unit/agent-readiness-v2-p2-crossfile.test.ts:410-470`).

## What is broken or missing

- `endPhase` skips the assertion when a caller passes custom `systems` without
  `expected` (`facade.ts:330-333`); that is the documented escape hatch, but it
  means a caller-supplied system list is unverified. Session callers are safe.
- The assertion compares names only, so a differently *configured* instance of
  the same slot passes by design (`tick.ts:122-126`). This is intentional but
  worth stating in the audit: set invariance, not configuration invariance.
- The agent-visible `systems` field is not produced by this assertion chain
  (F1), so the agent cannot use the observation to verify what the assertion
  verified.

## How to fix

Feed `session.expectedSystems` into the observation (F1) so the displayed list is
the asserted list.

## Runtime status

Not re-probed.
