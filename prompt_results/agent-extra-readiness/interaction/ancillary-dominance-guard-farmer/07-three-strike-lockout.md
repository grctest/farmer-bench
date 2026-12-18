# Stage 7 — Three-strike lockout

**Question.** Do repeated capped calls wrongly accumulate strikes and lock the
agent out of ancillary tools?

## Source evidence (source-verified)

- Strike accounting: `src/farmbench/runner/dispatcher.ts#invokeToolCore` (~1697–1707):
  `status = toolStatusForCode(result.code)`; `ok = status === 'ok' || 'queued' ||
  'partial'`. Only when `!ok` does `session.failureCounts.get(failureKey)+1`
  accrue; at `count >= 3` the `failureKey` is added to `session.lockedCalls`. On
  `ok`, `session.failureCounts.delete(failureKey)`.
- Guard check on a locked key: `dispatcher.ts` 1145–1176 and 1328–1337 return
  `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`; `invoke-guards.ts` lists
  `LIMIT_REACHED` last in guard order.
- `failureKey = name:canonicalHash({ args })` (dispatcher.ts 1145), so the lock
  is on identical failing calls, not on a tool-wide ban.
- Clearing: `failureCounts` / `lockedCalls` are cleared on phase transitions
  (`dispatcher.ts` 1687–1689); batch rollback keeps strikes monotonic
  (`runner/session-snapshot.ts` 123–133).
- Ancillary handlers return `OK` on every capped branch (see stage 6), so
  `ok === true` and the `delete` branch runs.
- Disclosure: `sessionOperatorTelemetry.phaseLocks` (dispatcher.ts 611–654) is
  attached to `get_observation` by `withObservationRounds`
  (`tools/tool-codes.ts` 110–132, wired at dispatcher.ts 1644–1649).

## What works

- Repeated **capped** ancillary calls cannot accrue strikes: `OK` is an accepted
  status, so the counter is deleted, not incremented. The suspected lockout
  seam is resolved.
- A genuine, repeated domain rejection (e.g. the same `NO_OFFER` call three
  times in a phase) does lock — correctly — and the agent can see
  `phaseLocks` with a clearing phase/tick in `get_observation` before retrying.
- Lock is per identical call, not per tool, and clears at the next phase.

## What is broken / missing for an AI agent

- No targeted runtime probe of the cap-vs-lock interaction was run (per operator
  instruction), so the conclusion rests on the static `OK` → `ok` chain above.
- Because `NO_OFFER` has no `enablingTool`, a naive agent that retries the same
  `NO_OFFER` call three times will lock itself out; that is correct dispatcher
  behavior but an avoidable orientation defect (stage 6).

## How to fix

No dispatcher change needed for the cap path. Add the `NO_OFFER` enabling hint
and (optionally) a `CAP_REACHED` success code; retain `phaseLocks` disclosure.

**Runtime note.** Runtime behavior was not re-probed; static file/symbol
evidence only.
