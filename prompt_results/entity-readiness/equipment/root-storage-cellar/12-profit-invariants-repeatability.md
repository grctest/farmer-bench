# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - evidence class **source-verified** (no runtime probe was performed in this audit).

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

A fixed-seed 365-day reconciliation through purchase/lease, fuel, maintenance, repair, lay-up and sale/auction would settle through `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; no run was executed in this audit (`src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`).

## Entity-specific checks

- Machine state, condition, hours and service clock are persisted fields that survive the year boundary.
- Technical support and economic viability are reported separately: technical support is source-proven; profitability is not established by any evidence in this pack.

## Findings

- `RC-CURE-TIMERS` **Medium** - Cure timers are lot-day arithmetic rather than a climate-driven process (Historical, not re-verified)

Back to the [pack index](../README.md).
