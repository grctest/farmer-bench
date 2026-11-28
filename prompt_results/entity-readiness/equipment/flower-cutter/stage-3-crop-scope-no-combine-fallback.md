# Stage 3: Crop scope and the no-combine-fallback rule — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

The exact crop scope is enforced at activation and a grain combine or header is refused; the prompt's Critical-fallback premise is already satisfied in source.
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

**Stage findings:** FC-01.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public action | `start_work_order` for a flower-scoped harvest, with `fieldId`/`cropId` and implement binding. |
| Registration / predicate | `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` admits `harvest` but **not** `cut_flowers` (FC-01). |
| Handler | `machine-capability.ts:652-695` — `flowerHarvestHeaderAllowed` refuses a grain header and requires a bound flower-scoped cutter with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: configure_machine`. |
| Engine mutation | On acceptance the order binds the cutter; no combine fallback can complete the cut. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| `flower_cutter.crop_scope` enforced at activation | source-verified | engine/scheduler/machine-capability.ts:652-695; engine/application-constraints.ts | present |
| Combine / corn header / generic mower refused | source-verified | machine-capability.ts:658-676 | present — no Critical finding |
| Out-of-scope crops refused | source-verified | machine-capability.ts:677-694 | present |
| `cut_flowers` is a schedulable operation | source-verified | scheduler/work-orders.ts#WORK_ORDER_OPERATIONS | absent (FC-01 High) |
| `cut_flowers` specialty mapping | source-verified | scheduler/index.ts#SPECIALTY_FOR_OPERATION:234 | absent (FC-01) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
