# Stage 4: Crew operability, qualification and per-cut labour — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Per-cut crew, hours and cash are published as booked custom-crew capacity in `HAND_HARVEST_LABOUR`; the worker-skill/stemCutRate path the prompt describes is not implemented.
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

**Stage findings:** FC-03.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public action | `start_work_order` / `manage_harvest` crew-window booking. |
| Handler | `registry-work-order-harvest.ts#handHarvestCrewCovers:48-61,485-510` queues when no crew window covers the day. |
| Engine mutation | `scheduler/capacity.ts#HAND_HARVEST_LABOUR` publishes cut_flowers 4 crew / 12 h/ac / 48,000¢/ac and sunflower_flowers 3 / 8 / 32,000¢; posted as booked crew cost. |
| Scheduler / Night | Queued orders activate with an actionable path; `runScheduledMaintenance`-style wage posting is not keyed to a stemCutRate. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Published per-cut crew/hours/cost seam | source-verified | scheduler/capacity.ts#HAND_HARVEST_LABOUR:87-115 | present |
| No-crew queue gate | source-verified | tools/registry-work-order-harvest.ts:48-61,485-510 | present |
| `workerSkillFactor`/`fatigueGainForHours`/`settleWorkerPay` keyed to the flower cut | source-verified | engine grep | absent (FC-03) |
| `stemCutRate`-derived hours | source-verified | engine grep | absent (FC-02/FC-03) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
