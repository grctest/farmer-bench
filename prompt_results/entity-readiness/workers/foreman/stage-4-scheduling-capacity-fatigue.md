# Stage 4 — Scheduling, capacity, and fatigue

**Stage verdict:** Partially functional. The foreman is real schedulable headcount and skill-scored work is live; however supervisory span adds no slots, fatigue has no automatic nightly recovery, and span assignment ignores the manager's own fatigue/injury.

## What the stage must do

`capacityResourcesForState` must include the foreman, `workerSkillFactor` must scale assigned work, and `updateWorkerDay` must accrue fatigue with nightly recovery through `runNightDomainPasses`. A foreman at high fatigue must not silently take more reports, the span cap must be enforced in `orgChart`, and work orders must bind to the foreman only where the task kind is allowed by `TASK_KIND_SPECS`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `capacityResourcesForState` derives `crew = 1 + employed`, so the foreman is live headcount | `scheduler/capacity.ts:80-109` (`:101`) | source-verified |
| Span of control does **not** add schedulable slots beyond headcount | `scheduler/capacity.ts:101`; `lat.md/scheduler.md:69` (design caveat) | source-verified |
| `workerSkillFactor` scales chore hours and graded harvest settlement | `workforce.ts:650-661`; `tools/registry/labor.ts:851`; `crop-completion.ts` | source-verified |
| `updateWorkerDay` accrues fatigue only for hours >8 in one call; no automatic nightly recovery exists | `engine/labor.ts:82-102`; `labor-system.ts:713-725,734-740` | source-verified |
| Only `timeOffDays` reduces worker fatigue (−12/night), set via `set_worker_schedule` | `labor-system.ts:713-725`; `tools/registry/labor.ts:595-649` | source-verified |
| Span cap enforced in org chart; manager fatigue/injury is **not** checked by `assignReport`/`canSupervise` | `delegation.ts:73-76,130-188,51-59` | source-verified |
| Work-order binding uses operation qualification (`SPECIALTY_FOR_OPERATION`, certs), not `TASK_KIND_SPECS` or the foreman blocklist | `scheduler/index.ts:209-307`; `delegation.ts:475-477` | source-verified |
| Runtime 365-day fatigue curve | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `set_worker_schedule` (domain `labor`, action `schedule`, `tools/registry/labor.ts:595-603`) generated schema admits `workerId`/`worker_id`, `shiftHours`/`shift_hours`, `timeOffDays`, `housing`, `escalationContact` (`input-schema-fallbacks.json` `set_worker_schedule`; COMMON keys at `input-schema-fallbacks.ts:422-443`). `assign_report` (domain `labor`, `tools/registry/delegation.ts:26-35`) generated schema admits `workerId`/`worker_id`, `managerId`/`manager_id`. `delegate_work_order` (`:244-252`) as in stage 2.

**Registration / availability predicate.** Single registrations; `assign_report.available` requires an employed hand (`delegation.ts:33-34`); `set_worker_schedule` has no state predicate. Provider visibility via `registry.ts:520-522,586-599`. No duplicate names (`registry.ts:432-441`).

**Handler.** `assignReport` rejects unknown worker/owner report, non-foreman manager and over-span (`delegation.ts:165-188`) — but never reads `worker.fatigue` or `worker.injury` for the manager (FW-06). `set_worker_schedule` sets `timeOffDays` (0..60) and `shiftHours` (`labor.ts:603-649`). `delegate_work_order` calls `delegateWorkOrder` with `operatorQualifiedForOperation` (`delegation.ts:255-268`).

**Engine mutation.** `upsertWorkerSeam(state,{workerId,managerId})` persists the report (`delegation.ts:181`; `task-assignments.ts` `upsertWorkerSeam`). `updateWorkerDay` writes `fatigue` and `payAccruedCents` (`labor.ts:97-101`); assignment writes `plan.fatigueGain` directly (`tools/registry/labor.ts:960-970`). Night `timeOffDays` branch decrements fatigue by 12 (`labor-system.ts:713-725`).

**Scheduler / Night caller.** `capacityResourcesForState` is called by `get_action_capacity` and the dispatcher session (`scheduler/capacity.ts:80`; `dispatcher.ts:1371`). `createSchedulerSystem` / `runScheduler` consumes slots and `operatorQualifiedForOperation` (`scheduler/index.ts:369,1317`). Night `runNightDomainPasses` (`labor-system.ts:583-614`) advances delegation, reliability and performance, but performs **no** general fatigue recovery for hired hands (`:734-740` re-derives fatigue with `hoursWorked = 0`, which `updateWorkerDay` maps to no change). Recovery exists only through the `timeOffDays` branch at `:713-725`.

**Persisted state + invariants.** `state.labour.workers[].fatigue` bounded to [0,100] by `updateWorkerDay` (`labor.ts:93-96`); org hierarchy checked by `assertOrgHierarchy` (`delegation.ts:130-158`) via `assertStateInvariants` (`invariants.ts:89,104`); `get_action_capacity` reports the same slots the dispatcher binds (source parity, `remediation-state.md:27`).

**Observation / alert.** `readiness.crew` publishes `fatigue` and `qualifiedOperations` per hand (`observe.ts:733-752`; `observe-views.ts:1920-1934`). `delegate_work_order` rejects an exhausted/injured target with `OPERATOR_EXHAUSTED` + `enablingTool:'rest_until_fit'` (`delegation.ts:287-289`), though `rest_until_fit` is owner-recovery-only (`labor.ts:491-512`) — a misleading enabling tool for a fatigued foreman.

**Ledger / NAV settlement.** Work-order fuel/wear costs post through `postWorkOrderCosts` (`scheduler/index.ts:1212`); chore fatigue/pay accrue to `payAccruedCents` and settle Nightly (`labor-system.ts:861-869`). No cash mint on capacity derivation. `postLedgerEntry` (`ledger.ts:132`) is the single balanced writer.

**Exact source symbols.** `capacityResourcesForState` `scheduler/capacity.ts:80`; `phaseCapacity` `:124`; `operatorQualifiedForOperation` `scheduler/index.ts:239`; `workerSkillFactor` `workforce.ts:650`; `updateWorkerDay` `labor.ts:82`; `assignReport` `delegation.ts:161`; `runNightDomainPasses` `labor-system.ts:583`; `createLaborSystem` `:623`. All `source-verified`.

## Gate detail

- **Exposed:** pass — capacity and schedule tools registered once with complete schemas.
- **Reachable:** pass — the foreman is included as hired headcount in every capacity read.
- **Executed:** pass — scheduler and Night run through `createStandardSystems` / `runTick` (`tick.ts:26-43,80-106`).
- **Effective:** partial — skill scaling and fatigue accrual are live; no automatic recovery (FW-07), and supervisory span is not a capacity multiplier.
- **Observable and recoverable:** partial — fatigue visible; recovery lever hidden in `set_worker_schedule` and the advertised `rest_until_fit` hint does not serve hired hands.
- **Settled and durable:** pass — fatigue/pay/seam state persist across ticks; ledger balanced.
- **Repeatable and economical:** technical partial (fatigue ratchet across a 365-day season without a discovered rest tool); economic Not verifiable.

## Findings touching this stage

FW-04 (Medium), FW-06 (Medium), FW-07 (Medium). See `findings-and-fixes.md`.
