# Stage 1: Identity and economics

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

digester is an energy site kind with catalog-backed capital, contract and capacity terms; `get_enterprise_status` publishes the herd gate, flat-revenue flag, structure condition, settlement due day and digestate lots (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`).

## Entity-specific checks

- `DIGESTER_MIN_HEAD` 100, `DIGESTER_CAPITAL_CENTS` 2,000,000, `DIGESTER_ANNUAL_REVENUE_CENTS` 1,000,000 and `BIOGAS_REVENUE_IS_FLAT` true are published; status exposes condition, head gate and settlement due date.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
