# Stage 7 - Three-strike lockout: can repeated capped calls lock the agent out?

## Design intent

Repeated *capped* calls must not accumulate strikes; only genuinely failing calls should.

## What the code does

- Failure key is `name:hash(args)` (`src/farmbench/runner/dispatcher.ts:1066-1067`).
- After a call: non-`ok` statuses increment the count; at 3 the key is added to `lockedCalls` (`dispatcher.ts:1612-1620`).
- Before a call: if the count is already >= 2, the third identical call is refused with `LIMIT_REACHED` and `lockedUntilPhase: 'next phase'`
  (`dispatcher.ts:1248-1260`).
- Locks and counts clear when the phase advances (`dispatcher.ts:1599-1603`) and at day/reflection resets (`:1426-1427`, `:1575-1576`).
- A capped ancillary call returns `OK` -> `ok` true -> `failureCounts.delete(failureKey)` (`:1619-1620`).

## What works

The prompt's suspected seam does not hold for caps: a capped call cannot contribute a strike, and any prior strikes for the same args are cleared by a successful capped call. Lockout is phase-scoped and recoverable.

## What is broken or missing

- Locks are keyed by exact args, so an agent is never locked out of the tool generally - only of repeating the byte-identical failing call. That is a weaker lockout than "locked out of ancillary tools", which is good, but means the risk described in the prompt is largely theoretical.
- Strike status is not visible before the lock (stage 1, F5).
- The capacity-bound rejections noted in stage 6 do count.

## How to fix

Expose strike counts in observation, and decide explicitly whether capacity-bound codes should count (stage 6).

## Runtime status

Not re-probed.
