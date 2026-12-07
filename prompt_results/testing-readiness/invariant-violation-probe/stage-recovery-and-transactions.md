# Stage: recovery and transactional dispatch

## Evidence matrix

| Property | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Reject without commit | yes | yes | every mutating call | yes | envelope | per call | yes |
| Session remains usable | yes | yes | after rejection | yes (source) | envelope | per call | yes |
| Fallback evidence | yes | yes | scoped runs | partial | warning sink | per attempt | yes |

## Trace

- Tool/schema: `invokeToolCore` in `src/farmbench/runner/dispatcher.ts` builds the envelope.
- Registration/availability: after a handler returns, the dispatcher validates `nextState` with `assertStateInvariants` unless the tool is read-only and state is unchanged (`dispatcher.ts:1518-1535`).
- Handler: on failure it returns `rejectedToolEnvelope(session, 'VALIDATION_ERROR', { reason: 'INVARIANT_VIOLATION', ... })` and returns before assigning `session.run` (`dispatcher.ts:1521-1536`). The handler's candidate state is discarded, so no half-applied mutation survives into the session.
- Engine mutation: state objects are immutable; the session is only reassigned after the gate passes (`dispatcher.ts:1536`).
- Scheduler/Night caller: the same dispatcher path is used in all phases; night rejects mutations with `PHASE_NOT_ALLOWED` before handlers (`lat.md/simulation.md:13`).
- Persisted state/invariants: a rejected call never writes a snapshot.
- Observation/alert: the rejection carries the invariant message in envelope data.
- Ledger/NAV: no ledger mutation is committed on a rejected call.
- Fallback warnings: `withFallbackWarnings` scopes an `AsyncLocalStorage` sink and `recordFallbackWarning` is deliberately a no-op outside it (`src/farmbench/core/fallback-warnings.ts:11-26`). This is documented (`lat.md/error-model.md:45-51`); a unit caller that forgets the scope silently drops evidence, which the docs acknowledge.

## Gap

`INV-05`: a handler that returns state violating an invariant is a programming fault, but the dispatcher reports it as `VALIDATION_ERROR` with `harness: false` (`dispatcher.ts:1522-1531`). `classifyToolError` reserves `HARNESS_ERROR` for unexpected faults (`src/farmbench/tools/tool-codes.ts:938-955`). Keeping the session usable is correct; the attribution is what is wrong.

## Evidence class

Source-verified (file:line). Runtime not re-probed (no dispatcher probe authorized).
