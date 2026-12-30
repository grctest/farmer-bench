# Gate 05 — Observable and recoverable

Pass criteria: observations, status tools, alerts, deadlines and opportunities disclose state,
prerequisites and the next enabling tool; rejection codes are specific and non-destructive;
retry and recovery paths work.

| Signal | Where | Enabling tool | Evidence |
|---|---|---|---|
| Crew role, skill, fatigue | `buildObservation().readiness.crew[]` | — | source-verified |
| Specialty + qualified chores | `specialty`, `stockChoresQualified`, `parlorQualified` | `manage_workforce` | source-verified |
| Duty status | `dutyStatus` (`present/late/no_show/none`) | — | source-verified |
| Standing duties + due days | `standingDuties[]`, `overdueDutyIds` | `manage_workforce` (per duty) | source-verified |
| Night exposure / fatigue | `nightWorkExposure`, `nightExposureCount` | `rest_worker` | source-verified |
| Bedding age | `herdCare[].beddingAgeDays` | `husbandry_task` | source-verified |
| Care due reasons | `herdCare[].due`, `overdueDays`, `daysUntilDue` | `husbandry_task` | source-verified |
| Overdue roster alert | `standingDutyAlerts` (`rosters:<id>`) | `manage_workforce` | source-verified |
| Crew hint | empty-crew `crewHint` | `hire_worker` | source-verified |
| Rejection codes | `WAGE_OUT_OF_BAND`, `SKILL_TOO_LOW`, `SPECIALTY_REQUIRED`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` | in `data.enablingTool` | source-verified |

- Every listed rejection leaves state unchanged (`source-verified`).
- No hidden state is required to recover: the observation disposes all the fields a
  text-only agent needs to reassign, refresh bedding, rest or train.

Verdict: **pass** (source-verified).
