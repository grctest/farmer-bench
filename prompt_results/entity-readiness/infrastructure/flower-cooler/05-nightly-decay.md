# Stage 5: Nightly decay and grade/spoilage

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

`advanceStoredCropQuality` decays bunches from persisted temperature/RH, live cooler condition and `failedStorageSpoilageFactor`; a cool humid hold preserves grade while a warm hold slides to b/c/cull (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`).

## Entity-specific checks

- A failed power/cooling event accelerates decay.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
