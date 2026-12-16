# Stage 13: Profit, invariants and repeatability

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

A fixed-seed year through construction, energy/labour, repairs and resale against grade preservation and avoided spoilage would settle through `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; no run was executed (`src/farmbench/engine/scoring.ts#scoreFarmRun`).

## Entity-specific checks

- Technical support and economic viability are reported separately: technical support is source-proven, profitability is not established.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
