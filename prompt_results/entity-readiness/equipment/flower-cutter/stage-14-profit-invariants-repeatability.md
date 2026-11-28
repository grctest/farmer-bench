# Stage 14: Profit, invariants and repeatability — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

A second season is source-supported through persisted cut counters, grade and condition; no per-entity cutter profit figure is published.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | partial | source-verified | See trace/evidence matrix. |

**Stage findings:** FC-06.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Full-season path | Purchase/lease → crew booking → bloom-window cut → cooler → service/repair → lay-up → resale. |
| Persistence | Hours, condition, cut memory and bunch grade persist through `runTick` and the year boundary. |
| Economics | No fixed-seed cutter driver or lens; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **committed-artifact.** |
| Evidence class | source-verified / committed-artifact (no runtime probe) |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Second-season state continuity | source-verified | engine/tick.ts#runTick; engine/state/invariants.ts#assertStateInvariants | present |
| Published per-cutter margin | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | absent (FC-06) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
