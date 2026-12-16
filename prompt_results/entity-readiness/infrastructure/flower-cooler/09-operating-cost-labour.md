# Stage 9: Operating cost and labour

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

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

`postFlowerCoolerOperatingCost` posts the daily energy/handling cost through the ledger from persisted state, and `flowerEnterpriseBudget` reads the cooler ledger cost as a per-crop line (`src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`).

## Entity-specific checks

- A caller cannot supply a zero-cost or free-cooling label.

## Findings

- `FC2-COST-ALWAYS` **Low** - Operating cost posts for a failed or empty cooler (Open)

Back to the [pack index](../README.md).
