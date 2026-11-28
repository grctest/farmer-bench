# Stage 7: Operation, capacity, buffers and refuel — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Cooler capacity gates the cut; the cutter has no on-board tank and diesel is debited against the bound tractor, a documented boundary.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** FC-05.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public actions | `start_work_order`, `refuel_machine`, cooler/transfer tools. |
| Handler | `storage-logistics.ts#storageCapacityAvailable` gates acceptance; `machinery-system.ts#fuelCapacityFor` returns null for the tankless implement and `#workOrderFuelBurnL` returns 0. |
| Engine mutation | Fuel burn is charged to the tractor; cut lots are gated by cooler capacity. |
| Night caller | Night refuel queue and storage-decay pass. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Cooler full blocks the cut with a next step | source-verified | storage-logistics.ts#storageCapacityAvailable | present |
| Cutter has no on-board tank | source-verified | equipment.json:751,765; machinery-system.ts#fuelCapacityFor, #workOrderFuelBurnL | present — tractor is power unit |
| Tractor dry queues refuel rather than free completion | source-verified | machinery.ts#machineFuelBurnL / fuel gate | present |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
