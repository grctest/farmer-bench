# Stage 4 — Scheduling, capacity and fatigue

**Gate result: Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PASS.**

Standing duties, Night rest/payroll advancement, fatigue accrual and no-show/injury risk are live. A worker cannot hold two machines at once. The caveats are that a "standing duty" is a **care chore** rotation (`CareTask`), not a field-machine-operation duty, `workerAvailable` does not itself consult duty assignments, and an over-capacity order stays queued with an activation path rather than being auto-routed to a contractor. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `manage_workforce` action `roster` / `run_round` / `gaps` (`tools/registry/workforce.ts:50-114`) | `labor`, `M/A/E` | `workforceToolEntries` at `registry.ts:173` | fallback keys `action`, `task`/`chore`/`duty`, `herdId`, `assignees`, `workerId`, `intervalDays`, `dutyId` |
| `assign_task`, `delegate_work_order` (`tools/registry/labor.ts:728`; `delegation.ts`) | `labor`/`operations` | labor/delegation groups | generated schemas include `workerId`, `kind`, `instructionText`, `workOrderId` |
| `get_action_capacity` (`scheduler.ts:170`), `get_work_order_resume` (`scheduler.ts:954`), `get_night_resume_plan` (`scheduler.ts:1236`), `resume_work_order` (`scheduler.ts:1090`) | `scheduler` | scheduler group | closed/read generated; resume schema requires `workOrderId` and engine-derived observed conditions |
| `rest_until_fit` (labor-performance group) | `labor` | `laborPerformanceToolEntries` | generated fallback |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `setStandingDuty` books an interval rotation with seeded attendance | `engine/workforce.ts:184-243`; `engine/workforce.ts:302-418` (`advanceStandingDuties`) | source-verified |
| `setStandingDuty` accepts only a `CareTask` (farm care chore), not a field operation | `engine/workforce.ts:184-191,192` (`isCareTask`) | source-verified |
| Standing duties advance at Night through `advanceDelegationNight` inside `runNightDomainPasses` | `engine/delegation.ts:237-282`; `engine/labor-system.ts:583-613` | source-verified |
| Duty rotation picks assignee by `completions.length % assignees.length` (not a per-day roster) | `engine/workforce.ts:317-319` | source-verified |
| `workerAvailable` gates employed/injury/fatigue/hours but **not** duty assignment | `engine/labor.ts:191-198` | source-verified |
| `updateWorkerDay` accrues fatigue (+5 per hour over 8) and pay (incl. overtime) | `engine/labor.ts:82-102` | source-verified |
| No-show/reliability rolls use `noShowProbFor`, `reliabilityScoreFor` | `engine/task-assignments.ts:381-400,479`; `engine/workforce.ts:321-328` | source-verified |
| Heat injury factor raises Night hazard from live temperature | `engine/safety-system.ts:69-76`; `engine/labor-system.ts:774-790` | source-verified |
| One operator cannot drive two machines (bound-id uniqueness + busy checks) | `engine/state/invariants.ts:842`; `tools/registry-work-order-activation.ts:591-595` | source-verified |
| Over-capacity orders stay queued and carry a Night re-validation path | `engine/scheduler/index.ts:469-472,780-839,1364-1527`; `scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| No scheduler auto-route to contractor exists | grep of `runScheduler` shows only queue/preempt; contractor booking is the separate `hire_contractor` tool (`tools/registry/machinery.ts:888`) | source-verified |

## Full trace

1. **Public action:** `manage_workforce(action='roster')` → `setStandingDuty`; `assign_task` / `delegate_work_order` → task queue; `resume_work_order` → re-validation.
2. **Registration/availability:** `manage_workforce` non-placeholder, `labor` domain; `delegate_work_order` appears only once an employed worker exists (scheduler delegation group / active-domain predicate).
3. **Validation/normalization:** generated closed schemas with `validateToolArgs`; `isCareTask` refuses unknown tasks (`workforce.ts:192`).
4. **Handler:** `setStandingDuty` validates task/assignees/interval/known worker/herd, writes `StandingDutiesState` via `withStandingDuties` (`workforce.ts:211-242`).
5. **Engine mutation:** `extendedSystems.standingDuties.duties[]`; Night `advanceStandingDuties` writes `completions[]`, `workerSeams.reliabilityScore`, `worker.morale`, `worker.payAccruedCents`, and `DUTY_NO_SHOW` / `DUTY_LATE` notices.
6. **Scheduler / Night caller:** `createSchedulerSystem` (`scheduler/index.ts:1317`) calls `runScheduler`; `capacityResourcesForState` (`scheduler/capacity.ts`) derives hands/machines; Night `runNightDomainPasses` (`labor-system.ts:583`) calls `advanceDelegationNight` → `advanceStandingDuties`, `rollWorkerReliabilityNight`, `advanceWorkerPerformanceNight`, payroll (`labor-system.ts:696-1040`).
7. **Persisted state + invariants:** `assertStandingDutiesState` (`invariants-extra.ts`) bounds duties/completions; `assertDelegationState`, task `wastedHours`/`progressHours` bounds; `assertUnique(boundOperatorIds)` (`invariants.ts:842`).
8. **Observation / alert:** `standingDutyAlerts` (`workforce.ts:421-442`) surfaces overdue duties; `observe` publishes `work_order` alerts naming `activate_work_order`, `paused_operator` alerts naming `repair_machine` + `activate_work_order` (`engine/observe.ts`); `get_action_capacity` reports the same slots as dispatch.
9. **Ledger / NAV settlement:** duty care costs post via `pay()` → `postLedgerEntry` (`workforce.ts:160-181,262-268`); wages accrue to `wagesPayableCents` and post at Night (`labor-system.ts:865-869,993-1040`); cash reconciliation feeds `scoreFarmRun`.

## Gaps carried to `findings-and-fixes.md`

- `F-10` — standing duty is care-task-only; no field-operation standing-duty rotation for a machine operator.
- `F-02`/`F-12` (carried) — a grounded machine or capacity shortfall does not automatically route to a contractor; the queued order has an activation/resume path.
- `F-05` (carried) — a caller-chosen `workerId` colliding with `W-owner` would be treated as the owner by this scheduler path.
