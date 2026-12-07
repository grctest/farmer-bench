# Stage 2 - Delegation night

Does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Night engine pass (also feeds status tools). |
| Registration/availability | `src/farmbench/engine/delegation.ts:420-503`; called at `src/farmbench/engine/labor-system.ts:621` and `495` (inside `runNightDomainPasses`). |
| Handler | Advances standing duties; for overdue non-terminal tasks: critical + unreviewed + no auto-verified foreman review -> `failed`, else `done`/`verified`; records `unreviewed_critical` verification outcome for failures. |
| Engine mutation | Task status, review state, verification records. |
| Scheduler/Night caller | Labour system Night branch; canonical order in `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:487-525`). |
| Persisted state/invariants | `taskAssignments` persisted; `assertOrgHierarchy` bounds the tree. |
| Observation/alert | Failed task + verification record; review backlog alert. |
| Ledger/NAV | Indirect: failed task drives pay withholding. |
| Source symbol | `src/farmbench/engine/delegation.ts#advanceDelegationNight`; `TASK_KIND_SPECS` critical flags (`src/farmbench/engine/task-assignments.ts:59-149`). |
| Evidence class | source-verified. |

## Trace

Critical kinds (`night_check`, `lambing_watch`, `scouting_transect`, `spray`, `spray_guard`, `harvest_support`, `ditch_mowing`, ...) that are overdue and unreviewed are marked failed unless an authorized foreman seam auto-verifies them above the review floor. This is a real state transition, not a notice. The double-call hazard is avoided: `runNightDomainPasses` receives `delegationAdvanced = isNight` after the labour system already called it (`src/farmbench/engine/labor-system.ts:621`, `1135`).

This stage is functional (with the owner-only exception in F16-3).
