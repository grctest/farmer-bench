# Stage 11: Interaction with the crop and enterprise served — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

A flower cut books graded bunch lots with cold-chain decay; observation reports bloom and grade facts.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public action | Flower-scoped harvest work order. |
| Handler | `crop-completion.ts#applyCropWorkOrderCompletion` and `flower-contract.ts` / `flower-quality.ts` book grade and stem-lot state. |
| Engine mutation | Grade/cold-holding decay survives `runTick`; cut outside scope is refused at activation. |
| Observation | `buildObservation` reports bloom window, rain risk and cut labour. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Cut books grade and bunch-lot state | source-verified | engine/crop-completion.ts#applyCropWorkOrderCompletion; flower-contract.ts | present |
| Grade survives into sale settlement | source-verified | engine/crop-completion.ts; engine/scoring.ts | present |
| Cut outside the two-crop scope refused | source-verified | machine-capability.ts:652-695 | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
