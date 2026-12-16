# Stage 7 - Three-strike lockout

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The three-strike lock lives in `src/farmbench/runner/dispatcher.ts#invokeToolCore`:
  identical failing calls are hashed into a failure key and locked after three
  strikes (`LIMIT_REACHED`, `lockedUntilPhase: 'next phase'`), as documented in
  `lat.md/tools.md#Dispatcher sessions` and `lat.md/runner-internals.md#Guards, limits, and validation`.
- Capped ancillary calls return `OK` (stage 6), so they do not increment the
  failure strike counter; the persona's core worry - "cap classified as
  rejection, lockout" - does not reproduce for the cap itself.
- Phase locks are exposed through `sessionOperatorTelemetry` (active and
  impending `phaseLocks`).

## What is broken or missing

- The lockout is per identical call (tool + arguments + phase + round hash), so
  varying an irrelevant argument on a genuinely failing call dodges the lock,
  while a legitimate identical retry after a transient refusal (for example
  `CAPACITY_EXCEEDED` after the owner rests) shares the same key within a phase.
- The agent is not told the strikes remaining before a call.

## Fix

- Publish `strikesRemaining` for the current failure key in the tool envelope
  advisory, and clear strikes when the underlying refusal condition changes
  (for example phase advance already does).
