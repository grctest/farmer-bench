# Stage 5: Build, repair and condition restoration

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

`construct_infrastructure` work orders are keyed by `assetId` with binding validated in the tool handler, and `repair_infrastructure_asset` restores condition for a real price and delay (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`).

## Entity-specific checks

- `repairInfrastructureAsset` restores condition to 100 and `failed: false`; `construct_infrastructure` orders are keyed by `assetId` and grant `CONSTRUCT_CONDITION_GAIN_PCT` 10 idempotently on `lastConstructWorkOrderId`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
