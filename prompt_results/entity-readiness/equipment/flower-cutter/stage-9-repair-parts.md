# Stage 9: Repair and parts — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Repair quotes, downtime bands and full/express/yard paths settle from persisted condition once.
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
| Public tools | `repair_machine` via `tools/registry/machinery-repair.ts#repairToolEntries` (full/express/yard). |
| Handler | `machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#dealerRepairQuoteCents`. |
| Engine mutation | Restored condition/hours match the quote; a rejected quote consumes nothing. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Quotes priced through published bands | source-verified | engine/machinery.ts#repairQuoteCents | present |
| Full/express/yard paths exposed with schemas | source-verified | tools/registry/machinery-repair.ts#repairToolEntries | present |
| Rejected quote consumes nothing | source-verified | machinery.ts repair guard paths | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
