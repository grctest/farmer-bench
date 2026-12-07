# Stage: session recoverability

Whether a valid call still succeeds in the next round after a collision
rejection.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Three-strike lock | failing call key | `lockedCalls` | sets lock at 3 failures | none | clears next phase | `lockedCalls` monotonic on rollback | `LIMIT_REACHED` + `lockedUntilPhase` | none | `dispatcher.ts:1059-1087,1244` | source-verified |
| Lock recovery metadata | n/a | n/a | `phaseLockRecovery` | none | next phase | n/a | `clearingPhase`, `expectedRecoveryTick` | none | `dispatcher.ts` (`phaseLockRecovery`); `lat.md/runner-internals.md:29` | source-verified |
| Success clears strikes | n/a | n/a | failure bookkeeping | none | n/a | deletes failure key on success | n/a | n/a | `dispatcher.ts:1598-1600` | source-verified |

## Trace

- A lock is keyed by `name:hash(args)` and scoped to the phase
  (`lockedUntilPhase: 'next phase'`); it does not block other tools or a
  different argument set.
- On a successful call the failure counter for that key is deleted
  (`dispatcher.ts:1598-1600`), so a corrected retry is not locked out.
- `ROUND_BUDGET_EXHAUSTED` does not consume the session's ability to call
  `end_phase`/`end_day`, which are exempted from the budget guard
  (`dispatcher.ts:1009-1010`), so the session can always advance to a new phase
  and clear a phase lock.

## Conclusion

Fully functional by source reading. Recovery is explicit (`lockedUntilPhase`,
`clearingPhase`, `expectedRecoveryTick`) and a valid call in the next round is
not blocked by a prior collision. Not runtime-probed.
