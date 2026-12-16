# Stage 4: Field blocking and work gating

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

`infrastructureFieldGate` names the failed asset ids, kinds and repair tool for a block, and `infrastructureBlocksField` blocks field work only for failed access/drainage assets while barns, storage, pumps and generators gate their own services (`src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate`).

## Entity-specific checks

- The tile-drainage failure floor (0.75) and machinery-access block both read current asset state, so a failed lane really stops machines reaching the field.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
