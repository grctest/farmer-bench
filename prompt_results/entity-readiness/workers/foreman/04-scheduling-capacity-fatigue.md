# Stage 4 — Scheduling, capacity and fatigue

**Gates assessed:** Reachable, Executed, Effective, Settled. **Result: Pass.** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Foreman included in capacity | `engine/scheduler/capacity.ts#capacityResourcesForState` :343-408 — crew `1 + employed` (:348-351, :389), onboarding factor :353-371 | source-verified |
| Skill scales assigned work | `engine/workforce.ts#workerSkillFactor` :1190-1209; `operatorQualifiedForOperation` skill floor :323, :350-355 | source-verified |
| Fatigue accrues and recovers nightly | `engine/labor.ts#updateWorkerDay` :178-199 + `fatigueGainForHours` :170-175; `NIGHT_FATIGUE_RECOVERY_POINTS = 12` :371; Night recovery in `labor-system.ts` :933-948 | source-verified |
| High-fatigue foreman cannot silently take reports | `engine/delegation.ts#supervisorAvailable` :68-74 uses `workerAvailable` (fatigue < 90); `assignReport` :242-244 returns `MANAGER_EXHAUSTED`; `assertOrgHierarchy` validates span | source-verified |
| Span cap enforced in orgChart | `spanFor` :88-91 (5 for foreman), `assertOrgHierarchy` :191-213 rejection on over-span, `assignReport` :246-251 `SPAN_EXCEEDED` | source-verified |
| Work orders bind only where task kind allowed | `operatorQualifiedForOperation` :303-305 foreman block; `delegateWorkOrder` :859-861; `TASK_KIND_SPECS` critical flags drive review (`task-assignments.ts:54-164`) | source-verified |
| Caller cannot forge capacity | `CALLER_ATTESTATION_ARG_KEYS` drop in `runner/tool-validation.ts`; `fatigueCapacityMultiplier` floors at 0.5 (`capacity.ts:106`); `crew` derived from payroll | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_action_capacity`, `delegate_work_order`, `assign_report`, `assign_task`, `end_phase`/`end_day` for the phase clock.
- **Registration/availability:** scheduler tool entries and delegation/labor entries; phase M/A/E on mutations, `*` on reads.
- **Handler:** `createSchedulerSystem` dispatch (`scheduler/index.ts:275-389`); `delegateWorkOrder` binds the preferred hand; `assignReport` binds standing reports.
- **Engine mutation:** work order `operatorId`/status; `workerSeams.managerId`; `WorkerState.fatigue` per worked hours.
- **Scheduler/Night caller:** `scheduler/index.ts#createSchedulerSystem` at each tick; `labor-system.ts#createLaborSystem` Night pass :568-1185; `runNightDomainPasses` :520-559.
- **Persisted state/invariants:** `state.labour.workers`, `state.workOrders`, `state.workerSeams`; `assertStateInvariants` after each tick.
- **Observation/alert:** `get_action_capacity` publishes the same derived slots; `crewReadiness` publishes fatigue/availability/span; alerts for `paused_operator`, `CAPACITY_SHORTFALL` (`scheduler/index.ts:1395-1400`).
- **Ledger/NAV:** work-order fuel/wear costs posted by `createSchedulerSystem`; fatigue does not post cash directly.
- **Exact source symbols:** `capacityResourcesForState`, `fatigueCapacityMultiplier`, `updateWorkerDay`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable`, `supervisorAvailable`, `spanFor`, `assertOrgHierarchy`, `operatorQualifiedForOperation`, `workerSkillFactor`.
- **Evidence class:** source-verified.

## Assessment

All gates pass. The foreman is real crew capacity, skill and fatigue are state-derived, the span-5 cap and the 90-point availability cutoff are enforced at assignment and in the invariant, and work orders bind only through the qualified-operation gate. No runtime success claimed.
