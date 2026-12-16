# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Settlement ticket/ledger | sale settlement posts cash and receivable (`src/farmbench/engine/ledger.ts`) | source-verified |
| Standing affects terms | `reputationPriceMultiplier`/`reputationTermsMultiplier` (`reputation.ts`) | source-verified |
| Rejections specific | market sale guards return codes | source-verified |

## Trace

- Tool: market sell
- Ledger: `postLedgerEntry`
- Class: source-verified

## Assessment

Pass.
