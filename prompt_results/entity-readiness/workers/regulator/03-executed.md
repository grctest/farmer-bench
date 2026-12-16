# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Inspection state | `violation.inspected` read by the standing view (`reputation.ts:503-505`) | source-verified |
| Observable | standing view in observation path | source-verified |

## Trace

- Observation: regulator standing
- Class: source-verified

## Assessment

Pass.
