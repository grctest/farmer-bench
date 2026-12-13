# Stage: mutation integrity

Design intent: the prompt asks that a rejected call leaves state and ledger unchanged, and `lat.md/design-decisions.md#Evidence over claims` asks for evidence rather than prose. `lat.md/error-model.md#Error taxonomy` names the canonical code set.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | envelopes are returned to the caller. |
| Reachable | Yes | every rejected call. |
| Executed | Yes | guards run before the handler (`src/farmbench/runner/dispatcher.ts:1268-`). |
| Effective | Yes | every guard branch returns `rejectedToolEnvelope(session, code, ...)` without calling the handler. |
| Observable/recoverable | Yes | the envelope carries `ok: false`, the code and context. |
| Settled/durable | Yes | no ledger or farm-state write happens on the rejection branches; `assertStateInvariants` runs after successful handlers. |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Order:** budget, args, tool lookup, phase, labor gate, validation, Night, prerequisite, bankruptcy, availability, failure lock, boundary validation, then the handler (`dispatcher.ts:1017-1269`).
- **Canonical codes:** `canonicalToolCode` keeps a registered code or maps a legacy alias (`src/farmbench/tools/tool-codes.ts:900-905`); `isKnownToolCode` gates ad-hoc literals such as `NO_CREW` (`:907-916`, `dispatcher.ts:1228-1231`).
- **Failure classification:** `classifyFailure` maps evidence to a `FailureClass` without guessing (`src/farmbench/runner/failure-classification.ts:57-80`).
- **Invariants:** `endPhase` validates on Night close (`src/farmbench/engine/facade.ts:332-336`); the dispatcher runs the post-handler boundary.
- **Ledger/NAV:** no posting on rejection.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class:** source-verified.

## Notes

No half-applied mutation path was found: session-level counters (`roundsUsed`, `failureCounts`, `lockedCalls`) do change on rejection, but farm state and ledger do not. That is the intended distinction between session bookkeeping and world state.
