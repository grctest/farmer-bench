# Stage 11 — Observation, status and the next enabling tool

**Verdict: Partially functional (source-only).**

`buildObservation` publishes the stockperson's specialty, skill, duties, fatigue, hours, night exposure, injury/illness, diagnostics and the next enabling tool; alerts and rejections name the closed gate and the enabling tool, and no hidden state is needed to recover. Minor gaps: some Night duty notices embed the enabling tool only in free text (STK-10), and a blocked herder path (manage_herd_work with no operator) does not surface the specialty requirement at all (STK-03).

## Evidence matrix

| Information | Where | Fields / tools | Evidence |
|---|---|---|---|
| Specialty + minSkill | `observe-views.ts:7198`; `manage_workforce action=status` | `crewReadiness[].specialty`, `specialtyNote`, `minSkill` | source-verified |
| Skill, fatigue, hours, exposure | `observe-views.ts:7185-7225` | `skill`, `fatigue`, `hoursUsedToday`, `shiftHours`, `nightWorkExposure`, `noShowProb`, `resignationRisk` | source-verified |
| Duties | `observe-views.ts:7070-7215` | `stockChoresQualified`, `dutyCount`, `overdueDutyIds`, `standingDuties[]` (with `enablingTool`), `dutyStatus` | source-verified |
| Diagnostics | `observe-views.ts:7269-7332` | herd `diagnostics[]` (`bcs`, `fec`, `quarantine`) from `latestHerdDiagnostics` | source-verified |
| Biosecurity / care status | `observe-views.ts:7246-7335`, `observe-alerts.ts:3743` | `disease.quarantined`, `breeding`, `care`, `enablingTool`, `biosecurity:standstill:<herd>` alert → `get_livestock_movements` | source-verified |
| Next enabling tool on care | `observe-views.ts:7332` | `careTool` = `husbandry_task` | source-verified |
| Next enabling tool on duties | `workforce.ts:1003` `standingDutyAlerts` | `enablingTool: 'manage_workforce'` | source-verified |
| Next tool on specialty rejections | care/chore/herd-work/herd-health handlers | `enablingTool: 'manage_workforce'` in data | source-verified |
| Missing-skill rejection | `setWorkerSpecialty` | `SKILL_TOO_LOW` (no enabling tool field — the agent knows `train_worker` from the description) | source-verified |
| Diagnostics not shown in observation if no reason | `observe-views.ts:7250` | herd is filtered to those with care reasons / low health / disease / treatment; a healthy herd's diagnostics are still in `get_herd_health_status` / `manage_livestock inspect` | source-verified |

## Notes

- Every rejection path loads `enablingTool` into `data` for `manage_workforce`, `husbandry_task`, `assign_task`, `manage_herd_work`, `run_herd_diagnostic` (skill-level exceptions return codes only).
- There is no hidden state prerequisite: re-reading `manage_workforce action=status`, `gaps`, `get_herd_health_status` and `get_herd_status` exposes the reason a gate closed.
- `DUTY_UNAVAILABLE` (Night) and `SKILL_TOO_LOW` notices show the enabling tool only inside message text (STK-10).

## Gaps recorded

- STK-10 (Low): Night duty notices do not carry structured `enablingTool`.