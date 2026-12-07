# Stage 5: Crew readiness

Does crew readiness mirror the herd detail, or is it only a coarse summary?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| standing duties with due day | Pass | `observe-views.ts:3082-3093` |
| overdue duty ids | Pass | `2969-2977` |
| qualifications per operation | Pass | `3113-3115` |
| blocked hauls with reason + tool | Pass | `3035-3058` |
| crew blocked capabilities/alternatives | **No** | declared `observe.ts:1241-1242`, never set |
| herd-care chore ownership | Partial | `stockChoresQualified` only when the worker specialty is `stockperson` (`2957-2964`) |

## Stage trace

- Tool/schema: `CrewReadinessObservation` (`observe.ts:1193-1287`).
- Handler: `crewReadiness` (`observe-views.ts:2940-3130`).
- Engine mutation: none.
- Scheduler/Night caller: reads work orders and assignments.
- Observation/alert: duties name `manage_workforce`; herd care is separate.
- Ledger/NAV: pay fields (`payAccruedCents`, `withheldPayCents`) are declared; accrual projection comes from `crewPayRampProjection` (`observe.ts:3473`).

Crew detail is richer than herd detail, but the same alternative-path gap applies.

**Stage verdict: partially functional.**
