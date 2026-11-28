# Stage 4 — Assisted reproduction — breeding and genetics farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_sync_protocol`, `transfer_embryo` | protocol/transfer ids, donor, recipient | advancedReproductionToolEntries | `scheduleSyncProtocol`/`transferEmbryo` validate ids, breedable/open herd, donor compatibility and seeded success | live `advanceReproductionNight` resolves pending AI | protocol and transfer records observable | source-verified |
| alerts | engine | advancedReproductionAlerts:431 | due/overdue events | none | no enablingTool | source-verified |

## Complete trace

Protocols and transfers are registered with unique ids, costs and seeded outcome resolution through a live Night caller; donor EPDs are stamped onto embryo-transfer pregnancies (`donorGeneticsStamp`). The only defect is that due/overdue alerts do not name the resolving tool (BG-16).

## Findings raised in this stage

- **BG-16 (Low) — alert lacks enabling tool.**
