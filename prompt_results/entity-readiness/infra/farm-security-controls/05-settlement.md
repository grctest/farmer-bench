# Stage 5: Settlement

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`src/farmbench/engine/finance/transfers-night.ts#theftNight` prices high/medium/low events at 25,000/10,000/2,500c multiplied by the deterrence factor, caps the debit at available cash, and books any uncovered remainder once per year as a payable (`postUncoveredObligation`).

## Entity-specific checks

- Loss debits cash/inventory once and NAV reflects it.
- An alarm with no loss path would be a finding; here the alarm feeds response work.

## Findings

- `SEC-NO-ENTITY-MARGIN` **Medium** - No fixed-seed 365-day entity margin (Open)

Back to the [pack index](../README.md).
