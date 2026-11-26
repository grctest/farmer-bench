# Stage 4 — Scheduling, capacity and fatigue

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_workforce action=roster|run_round|gaps` `src/farmbench/tools/registry/workforce.ts:50-114`; schema keys include `assignees, intervalDays, dutyId, workerId` (`input-schema-fallbacks.json`) | Duty roster tools exposed; duty `task` is a `CareTask`, not a spray operation | source-verified |
| Registration / availability predicate | `workforceToolEntries` `workforce.ts:30-39`; `spray_field` `src/farmbench/tools/registry/field-work.ts:118-123`; `activate_work_order` in `src/farmbench/tools/registry/scheduler.ts` | Both ungated in M/A/E | source-verified |
| Handler | `setStandingDuty` `src/farmbench/engine/workforce.ts:184-243`; `runDutyRound` `:246-295`; `attemptCertification` exam path; `maybeActivateCropWorkOrder` `src/farmbench/tools/registry-work-orders.ts:1453-1533` | Standing duty books care-task rotation only; work orders auto-bind or queue | source-verified |
| Engine mutation | `advanceStandingDuties` `workforce.ts:302-418` (seeded attendance, morale/reliability deltas, care stamp); `workerAvailable` `src/farmbench/engine/labor.ts:191-198`; `updateWorkerDay` `:82-102`; `slipForOperator` `src/farmbench/engine/scheduler/index.ts:175-202` | Fatigue ≥90 exhausts/pauses; stand-by reserve holds hours | source-verified |
| Scheduler / Night caller | `advanceDelegationNight` `src/farmbench/engine/delegation.ts:237-283` calls `advanceStandingDuties` `:241`; `runNightDomainPasses` `src/farmbench/engine/labor-system.ts:583-614` calls `advanceDelegationNight` `:591`; `createLaborSystem` calls it at Night `:1070`; `createSchedulerSystem` `scheduler/index.ts:1317-1696` | Standing duties and rest advance at Night; fatigue rechecked per tick | source-verified |
| Persisted state + invariants | `StandingDutiesState` `workforce.ts:105-116`; `DutyCompletionRecord` `:95-103`; `assertStandingDutiesState` `src/farmbench/engine/state/invariants.ts:110-111` | Duties/completions persist and are validated | source-verified |
| Observation / alert | `standingDutyAlerts` `workforce.ts:420-442`; `buildObservation` readiness `observe.ts:1514-1518`; paused-order alerts naming `activate_work_order` (`src/farmbench/lat.md/tools.md:19-24`, source `observe-alerts.ts`) | Overdue duties and stalled orders surface | source-verified |
| Ledger / NAV settlement | `runDutyRound` pays `CARE_EXPENSE_ACCOUNTS` via `pay()` `workforce.ts:160-181,262-268`; wages accrue then `settleWorkerPay` `labor.ts:125-167` → `wagesPayableCents`; `pay_payroll` `src/farmbench/tools/registry/labor-payroll.ts:18-158` | Duty pay and wages post once; no payroll NAV asset | source-verified |

## Full trace

- **Public tool/action + schema.** `manage_workforce(action='roster', task, assignees, intervalDays, herdId)`; `run_round(dutyId, workerId)`; `gaps`. `task` must satisfy `isCareTask` (`workforce.ts:192,58`), so a spray standing duty cannot be booked (SH-05).
- **Registration/availability.** All entries single, provider-visible, phase M/A/E.
- **Handler.** `setStandingDuty` validates task, interval 1–30, known workers/herd, dedupes by `DUTY-<task>-<herdId>`; `advanceStandingDuties` materialises due duties with `rollTaskAttendance` using `noShowProbFor`.
- **Engine mutation.** `workerAvailable` checks employed/injury/fatigue/hours but **not** duty assignments (SH-05). `runScheduler` rechecks fatigue ≥90 for bound operators (`:485-512`) and pauses; `slipForOperator` reduces productive hours for fatigue.
- **Scheduler/Night.** `advanceStandingDuties` is reached via `advanceDelegationNight` in the shared `runNightDomainPasses`; verified live in both hired-crew and owner-only branches of `createLaborSystem` (`:1070`, `:659-665`). A spray order cannot bind an operator already committed in the same pass because `boundOperatorIds`/used slots are consulted (`:711-758`); scheduler re-qualifies at dispatch (`:759-778`).
- **Persisted state/invariants.** Roster seam validated by the invariant hub; completions capped at 64.
- **Observation/alert.** `standingDutyAlerts`, `readiness.crew`, work-order alerts with enabling tools.
- **Ledger/NAV.** Duty rounds post care expense; Night converts `payAccruedCents` to `wagesPayableCents`; `pay_payroll` posts cash once. Over-capacity requests queue with `workOrderId/status/enablingTool=activate_work_order` on the proposed path (`registry-work-orders.ts:1476-1482`), though the common auto-bind queue path omits `enablingTool` (`:351-355`).

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Roster/work-order tools exposed with full schemas |
| Reachable | Partial | Standing duty cannot target spray work (SH-05) |
| Executed | Pass | Scheduler, Night passes and queue/activation are live |
| Effective | Partial | Fatigue/exhaustion real; duty assignments not honoured by `workerAvailable` (SH-05) |
| Observable | Pass | Duty gaps, readiness and work-order alerts |
| Settled | Pass | Duty wages and payroll post once |
| Repeatable | Not re-probed; partial | Cooldown-free re-rostering works; no dispatcher probe |

## Stage verdict

**Partially functional.** Work-order capacity, fatigue and Night advancement are genuinely wired, but the advertised `setStandingDuty` path is care-only: there is no spray standing duty, and `workerAvailable` does not respect duty assignments.
