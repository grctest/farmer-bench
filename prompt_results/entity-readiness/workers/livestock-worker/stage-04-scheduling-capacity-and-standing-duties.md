# Stage 4 — Scheduling, capacity and standing duties

**Stage verdict: Partially functional.** `setStandingDuty` writes persisted daily duties with skill gates; `nightWorkExposure` adds fatigue at Night rather than granting recovery.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | roster exposed |
| Reachable | PASS | skill gate |
| Executed | PASS | duty persisted |
| Effective | PARTIAL | night exposure debit |
| Observable and recoverable | PASS | overdue alerts |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | cadence |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Bedding older than 7 days penalised (`BEDDING_DRY_DAYS`) | `src/farmbench/engine/care.ts:331-345` | source-verified |
| `night_check`/`lambing_watch` carry night premium 1.25 and minSkill 0.3/0.6 | `src/farmbench/engine/task-assignments.ts:55-75` | source-verified |
| `nightWorkExposure` on `WorkerState` drives +5/night and burns recovery | `src/farmbench/engine/labor.ts:63-71; labor-system.ts:1015-1038` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` action `roster` / `spray_duty`. _[source-verified]_
- **Handler.** `setStandingDuty` checks every assignee; `MAX_STANDING_DUTIES=16`. _[source-verified]_
- **Engine mutation.** `StandingDutyRecord` persisted in `extendedSystems.standingDuties`. _[source-verified]_
- **Scheduler / Night.** `dutyHoursForWorkerOnDay` counts completed rounds; `nightWorkExposure` debits fatigue. _[source-verified]_
- **Observation.** `standingDutyAlerts` reports overdue duties. _[source-verified]_

## Consequence

Mustard-day tasks are real work exposure, not a notice; recovery caveat recorded in LW-03.
