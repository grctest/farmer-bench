# Stage 4: Deterrence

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

`theftDeterrenceFactor` starts from `CAMERA_LOSS_SHARE` 0.25 when a serviced, powered camera exists, multiplies each live control's coverage by condition, applies 0.9 for a patrol within seven days and multiplies `theftExposureFactor` (failed fence +0.35, failed gate +0.2), then clamps to 0.05..1 (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`). `get_security_status` publishes the derived factor.

## Entity-specific checks

- The factor is the single live authority connecting controls to the Night theft loss.
- A failed asset raises exposure while controls lower deterrence.

## Findings

- `SEC-STACK-FLOOR` **Medium** - Distinct controls stack multiplicatively to the 0.05 floor (Open)

Back to the [pack index](../README.md).
