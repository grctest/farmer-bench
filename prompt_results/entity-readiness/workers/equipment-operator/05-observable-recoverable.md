# Gate — Observable and recoverable

**Verdict: pass (source-verified).** Operator state, prerequisites, deadlines and next enabling tools are disclosed; rejection codes are specific and non-destructive; retry is possible after the enabling action.

## Evidence matrix

| Criterion | Evidence | Class | Result |
|---|---|---|---|
| Observation depth | worker view exposes role, skill, certs, specialty, fatigue, hours, wage, no-show risk, qualification sets, blocked hauls | source-verified | Pass |
| Status/deadlines | payroll due day/penalty, certification cooldown, work-order pause reason, calibration alerts | source-verified | Pass |
| Next enabling tool | alerts carry `enablingTool` (e.g. `calibrate_equipment`); activation errors carry `enablingTask`; hire validation points at `manage_workforce` | source-verified | Pass |
| Specific rejection codes | `OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `SPECIALTY_REQUIRED`, `DAILY_HOURS_EXCEEDED`, `COLD_START_REFUSED`, `WAGE_OUT_OF_BAND` | source-verified | Pass |
| Retry/recovery | `resume_work_order` re-validates; `delegate_work_order` reassigns; `rest_worker` recovers fatigue; `calibrate_equipment` clears calibration block | source-verified | Pass |

## Links

- [Stage 9](09-duties-and-interactions.md) · [Stage 11](11-observation-and-recovery.md)

