# Stage: no half-applied mutation

Whether a rejected call leaves farm state and the ledger unchanged.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Guard rejection | n/a | n/a | returns envelope before handler | none | none | none | rejection code | none | `src/farmbench/runner/dispatcher.ts:997-1240` | source-verified |
| Post-commit invariant | n/a | n/a | `invokeTool` | commits replacement state | n/a | `assertStateInvariants(nextState)` | n/a | n/a | `dispatcher.ts:1520`; `engine/state/invariants.ts:117` | source-verified |
| Batch rollback | batch | n/a | `invokeBatch` | rollback on first failure | n/a | snapshot restore | n/a | n/a | `lat.md/tools.md:21-23`; `runner/session-snapshot.ts` | committed-artifact + source-verified |
| Tick invariant | n/a | n/a | `runTick` | tick mutation | Night tick | `assertStateInvariants(current)` | n/a | n/a | `engine/tick.ts:87,117` | source-verified |

## Trace

- Every guard branch returns a `ToolEnvelope` without reaching `tool.invoke`,
  so a rejected call cannot mutate state or post to the ledger.
- On success, the dispatcher commits the handler's replacement state and then
  runs `assertStateInvariants` (`dispatcher.ts:1520`), so a corrupt post-state
  throws rather than persisting.
- `invokeBatch` snapshots mutable seams and rolls back state and transcript
  together on the first failure (`session-snapshot.ts#snapshotSessionMutable`/
  `restoreSessionMutable`, described in `lat.md/runner-internals.md:45`).

## Conclusion

Fully functional by source structure. No half-applied mutation path was found for
a guarded rejection.
