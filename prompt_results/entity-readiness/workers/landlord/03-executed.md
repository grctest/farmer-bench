# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Restrictions/clawbacks are engine state | lease agreement fields + conservation restrictions (`lat.md/finance.md`, leases registry) | source-verified (documented) |
| Rejections are specific | lease tools return codes | source-verified |
| Reachable from opening | opening farm leases 40 acres from the named lessor (`scenario.ts:573`) | source-verified |

## Trace

- Tool: lease actions
- Symbols: `LeaseAgreement`
- Class: source-verified

## Assessment

Pass.
