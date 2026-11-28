# Stage 8: Wear, service and breakdown — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Published wear, service interval and breakdown hazard run on live ticks against the cutter record.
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
| Public readouts | `get_machinery_status`, `get_upkeep`. |
| Handler | `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineHoursUntilService`; `machinery-system.ts#runScheduledMaintenance`. |
| Engine mutation | Hours/condition persist; service debits published cost; breakdown notice disclosed. |
| Night caller | `createMachinerySystem` per-tick pass and night service. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Per-period wear persists hours/condition | source-verified | engine/machinery.ts#applyMachineWear | present |
| Service interval counts down truthfully | source-verified | engine/machinery.ts#machineHoursUntilService, #MACHINE_SERVICE_INTERVAL_HOURS | present |
| Breakdown evaluated on live tick with alert | source-verified | engine/machinery.ts#breakdownHazard, #rollBreakdown | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
