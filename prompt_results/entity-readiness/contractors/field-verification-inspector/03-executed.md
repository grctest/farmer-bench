# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Executed effect | a check compares order effect data against machine bounds and skill, returns an outcome, and prices missing records into the ledger and owner hours | source-verified |
| Night or settlement caller | the effect path has a Night/settlement caller in the owning engine module | source-verified |

## Trace

- Night: owning engine Night pass
- Class: source-verified

## Assessment

Pass: a helper alone would not count; the effect has a caller.
