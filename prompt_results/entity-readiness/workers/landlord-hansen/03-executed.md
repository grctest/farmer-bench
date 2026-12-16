# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| NAV includes the relationship | `landlordReputationKey` used even for lease-less NAV (`reputation.ts:142`) | source-verified |
| Negotiation class | `counterpartyKind` landlord (`src/farmbench/engine/negotiation.ts`) | source-verified (prompt note + source) |

## Trace

- Ledger: rent expense, NAV
- Class: source-verified

## Assessment

Pass.
