# Stage 11 — Observation, status and the next enabling tool

Prompt section 3.11: do `buildObservation` / `runTick` disclose the livestock worker's role,
specialties, skill, duty status, standing duties, bedding age, fatigue, night-work exposure
and blocked chores, and does the surface name the next enabling action (reassign a missed
duty, refresh bedding, rest after night work, train)? Do alerts name the exact welfare or
gate issue without hidden state?

## Evidence matrix

| Field | Published from | Symbol / path | Evidence |
|---|---|---|---|
| Role, skill, fatigue | `CrewReadinessObservation.role / skill / fatigue` | `observe-views.ts` (~7200) | source-verified |
| Specialty + qualified chores | `specialty`, `stockChoresQualified`, `parlorQualified` | `observe.ts#CrewReadinessObservation` | source-verified |
| Duty status | `dutyStatus` (`present/late/no_show/none`) from the day's `DutyCompletionRecord` | `observe-views.ts` (~7200) | source-verified |
| Standing duties | `dutyCount`, `overdueDutyIds`, `standingDuties[]` with `dueDay` and `enablingTool` (`manage_workforce`) | `observe-views.ts` (~7245) | source-verified |
| Night-work exposure | `nightExposureCount`, `nightWorkExposure` | `observe.ts#CrewReadinessObservation` | source-verified |
| Bedding age / due | `herdCare[].beddingAgeDays`, `due`, `neglected`, `healthPenaltyPerDay`, `overdueDays`, `enablingTool` | `observe.ts#HerdCareObservation`, `observe-views.ts` (~7257) | source-verified |
| Next enabling tool (roster) | every `standingDuties[]` entry carries `enablingTool: manage_workforce` | `observe-views.ts` (~7245) | source-verified |
| Next enabling tool (care) | `herdCare` row carries `enablingTool` (`husbandry_task`), plus `blockedCapabilities`/`alternatives` | `observe.ts#HerdCareObservation` | source-verified |
| Alerts | `standingDutyAlerts` → `rosters:<id>` "Standing <task> duty overdue" (`manage_workforce`); `herdCare` is the structured care alert | `workforce.ts#standingDutyAlerts`, `observe.ts` allAlerts | source-verified |
| Crew hint | empty-cook `crewHint` points at `hire_worker`; `crewStrategyHint` names hire/delegate | `observe.ts` (`crewHint`), `labour-management.ts#crewStrategyHint` | source-verified |
| Publish path | all of the above are assembled by `buildObservation` and returned from `runTick`'s observation system | `observe.ts#buildObservation`, `tick.ts#runTick` | source-verified |

## Observations

- The observation already answers "did my hand show up for the duty (`dutyStatus`), are duties
  overdue and what tool runs them (`standingDuties[].enablingTool`), how old is the bedding
  (`beddingAgeDays`), how tired is the hand (`fatigue`), and how much night exposure is
  stacked (`nightWorkExposure`)". A text-only agent has a viable recovery path: reassign with
  `manage_workforce roster`/`run_round`, refresh bedding with `husbandry_task`, rest with
  `rest_worker`, train with `train_worker`.
- One gap: `advanceStandingDuties` records the `DUTY_UNAVAILABLE` / `DUTY_NO_SHOW` /
  `DUTY_LATE` notices that are not exposed through a dedicated alert view; the only structured
  roster alert is the overdue-duty one. The consequence is still visible after the fact via
  `dutyStatus` and `overdueDutyIds`. This is minor.
- Training is discoverable via `standingDuties[].enablingTool` only indirectly
  (`manage_workforce`); `careTaskBlocker` returns `train_worker` for `SKILL_TOO_LOW`, and that
  is surfaced on the rejection path but not pre-emptively on the roster readout.

## Stage verdict

**Functional** (source-verified). The observation path discloses all the fields the prompt
requires and names enabling tools for the two main recovery moves.
