# Stage 11 - Observation, status and the next enabling tool

Stage verdict: **Partially functional**.

The crew row and herd views disclose specialty, skill, duties, fatigue, hours, diagnostics and withdrawal; the health status tool publishes the programme. A departed assignee's no-show and the unpriced Night round are not disclosed.

## Trace

| Field | Evidence (source-verified) |
|---|---|
| Crew row | [[src/farmbench/engine/observe-views.ts]] 4056-4110: `specialty`, `specialtyNote`, `stockChoresQualified`, `dutyCount`, `overdueDutyIds`, `standingDuties`, `dutyStatus`, `nightExposureCount`, `nightWorkExposure`, `fatigue`, `hoursUsedToday`, `certifications`, `injury`, `illness`.
| Herd care | `beddingAgeDays`, `care.reasons`, withdrawal clocks (observe-views.ts:3597-3623, 4158).
| Health programme | `get_herd_health_status`: tasks, due, coverage (herd-health.ts:145-190).
| Alerts | `standingDutyAlerts` merged (observe-views.ts:450); `CARE_OVERDUE` (livestock-tick.ts:451-468).
| Next enabling tool | `enablingTool` on duties (`manage_workforce`), rejections name `manage_workforce` / `train_worker` / `rest_worker` (workforce.ts:703-710; animal-care.ts:450-465; herd-health.ts:80-90).

## Findings

- **STK-03 (Medium)** - the no-show loop of a departed assignee is invisible in the worker view.
- **STK-01 (High)** - the observation cannot distinguish a priced manual round from the unpriced Night round.
