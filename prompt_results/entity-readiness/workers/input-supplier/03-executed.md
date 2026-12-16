# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Observable | standing in observation path (`regulatorStandingView`-style views; `reputation.ts`) | source-verified |
| Rejections specific | input order validation returns codes (`input-market.ts`) | source-verified |

## Trace

- Class: source-verified

## Assessment

Pass.
