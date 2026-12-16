# Stage 1: Catalog identity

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

`SECURITY_CONTROLS` publishes lighting 180,000c (0.2 coverage, powered), alarm 260,000c (0.28), locks 45,000c (0.12) and GPS tracker 120,000c (0.22), each with 365-day persistence and caps of 12 controls and 12 alarms; `installSecurityControl` accepts only catalog kinds (`src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`).

## Entity-specific checks

- A caller-declared control kind outside the catalog is rejected.
- `MAX_SECURITY_CONTROLS`/`MAX_SECURITY_ALARMS` cap retained records.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
