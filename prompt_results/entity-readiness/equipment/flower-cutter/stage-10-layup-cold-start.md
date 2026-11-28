# Stage 10: Winter lay-up and cold start — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Lay-up and cold-exposure/cold-start penalties are live state transitions.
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
| Public tools | `lay_up_machine`, cold-start retry. |
| Handler | `machinery-system.ts#applyMachineLayUp`, `machinery.ts#machineColdExposureLossPct`, `#coldStartFailureRisk`. |
| Engine mutation | Lay-up state blocks hitching until an activation path; exposure capped per night/year; retry is non-destructive. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Lay-up changes stored state and has an activation path | source-verified | machinery-system.ts#applyMachineLayUp | present |
| Exposure and cold-start penalties published and applied | source-verified | machinery.ts#machineColdExposureLossPct, #coldStartFailureRisk | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
