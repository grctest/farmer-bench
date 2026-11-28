# Stage 5: Best and worst field conditions — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Trafficability, bloom stage, weather and cooler state reach the work-order gates; wear and rate use persisted condition.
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
| Public readouts | `get_field_status`, `get_weather_forecast`, `get_machinery_status`, `buildObservation`. |
| Handler | `machine-capability.ts` trafficability gate; `machinery.ts#weatherWearMultiplier`, `#machineGrounded`, `#machineWorkRateFactor`. |
| Engine mutation | Wear multiplier and rate factor persist on the machine; rain/bloom damage flows into cut grade. |
| Night caller | Daily wear and weather pass. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Weather/grounded gates use persisted state | source-verified | engine/machinery.ts#weatherWearMultiplier, #machineGrounded | present |
| Condition scales cut rate | source-verified | engine/machinery.ts#machineWorkRateFactor | present |
| Bloom/cooler facts reach observation | source-verified | engine/observe.ts#buildObservation | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
