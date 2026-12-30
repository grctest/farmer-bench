# Gate 05 — Observable and recoverable

Pass criteria: observations, status tools, alerts, deadlines and opportunities disclose
state, prerequisites and the next enabling tool; rejection codes are specific and
non-destructive; retry and recovery paths work.

| Disclosure / rejection | Where | Evidence |
|---|---|---|
| crew readiness: role, skill, fatigue, hours used, shiftHours, wage, no-show prob, resignation risk, specialties, qualifiedOperations | `observe-views.ts` `crewReadiness` (buildObservation) | source-verified |
| ramp days remaining in readiness | `observe-alerts.ts#crewPayRampProjection` | source-verified — **FW-02: passes the day phase** |
| pending soil test: `testId`, `availableYearIndex/Day`, `daysUntilAvailable` | `observe-views.ts` field `pendingSoilTest` | source-verified |
| `get_field_status` pending tests list | `tools/registry/observability.ts` | source-verified |
| `crewHint` pointing at `hire_worker` | `buildObservation` | source-verified |
| sub-skill chore rejection | `planChore` `OPERATOR_NOT_QUALIFIED` (with enabling `manage_workforce` where applicable) | source-verified |
| exhausted/injured rejection | `assign_task` `OPERATOR_EXHAUSTED` → `rest_worker`; `soil_test` **inverted** → **FW-01** | source-verified |
| wage band rejection | `WAGE_OUT_OF_BAND` with `{wage, min, max, role, band}` | source-verified |
| knowledge of next action | observation `opportunities`, `alerts` and `enablingTool` normalised through `noticeEnablingTool` | source-verified |
| failure recovery | `rest_worker`, `set_worker_schedule`, `manage_workforce` specialty, `train_worker`, `pay_payroll` | source-verified |

**Findings:** FW-01 (High, inverted `soil_test` `enablingTool`), FW-02 (Medium, ramp days
off by up to 2 in peak phases), FW-04 (Medium, specialty prerequisite not surfaced at hire),
FW-06 (Low, `set_worker_schedule` clears approved leave).

Verdict: **partial** (source-verified) — recovery exists, but two rejection/observation
surfaces mis-describe state.
