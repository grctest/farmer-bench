# Stage 09 — Interaction with the crop enterprise it serves

**Stage question:** Is the till-to-field loop real (persisted residue, compaction, seedbed), does clearing a failed stand remove it and permit replant, and does a no-till field refuse the order?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Failed stand removed and compaction/deep state written | `engine/crop-operations.ts:1846-1875` | source-verified | true |
| Residue, compaction, weed seedbank, phosphorus persisted | `engine/crop-operations.ts:1876-1905` | source-verified | true |
| No-till forbids `till` | `engine/tillage-policy.ts:75-83` | source-verified | true |
| Create-time refusal `TILLAGE_SYSTEM_CONFLICT` | `tools/registry-work-orders.ts:531-540` | source-verified | true |
| Invariant re-asserts policy | `engine/state/invariants-extra.ts:1874` | source-verified | true |
| Worn plow relieves less (condition factor) | `engine/crop-operations.ts:1760-1788` | source-verified | true |
| Replant after stand failure | `tools/registry/scheduler.ts:964` (replant path) | source-verified | true |

## Trace

`start_work_order(operation='till')` -> field found -> no-till policy check -> order -> scheduler completes -> `applyFieldOperationCompletion` till branch -> if `cropStand.stage === 'failed'` the stand is deleted and residue/soil/compaction written -> `replant` path can then create a new planting order -> persisted field -> later crop reads `deepCompaction`/`rootingDepthCm` in soil grading.

## Specifics and gaps

- A till pass on a non-failed stand does not delete the stand; it only writes soil/residue/seedbed, which is correct.
- No-till refusal is non-destructive: no order is appended and no soil changes.
