# Stage 5 - Observable and recoverable

**Gate:** observations disclose state and next enabling tool; rejections specific and non-destructive.

| Check | Evidence | Class |
|---|---|---|
| Duty alerts | `standingDutyAlerts`; `gaps` action (`src/farmbench/engine/workforce.ts`; `lat.md/machinery-labor.md`) | source-verified |
| Specific codes | `DUTY_NO_SHOW`, `DUTY_LATE` (`workforce.ts:667`, `:826`) | source-verified |
| Exhaustion code | `OPERATOR_EXHAUSTED` at fatigue >=90 (`src/farmbench/engine/labor.ts:491-502`) | source-verified |
| Non-destructive | refusals return unchanged state | source-verified |

Trace: tools `manage_workforce` gaps, `get_worker_performance` · read-out entries · observation payload · no ledger · symbols `standingDutyAlerts` · source-verified.

Assessment: Pass.
