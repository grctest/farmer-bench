# Verification

Static re-verification on **2026-12-30** against the current `src/` and `lat.md/` tree.
**No runtime probe was executed**; no `bun test`, no check chain, no live provider.

Audit metadata recorded for any evidence used: seed = none (no probe), ruleset = standard,
opening scenario = `standard` (canonical), horizon = 365 days (source arithmetic only).

## What was run

| Check | Command | Result |
|---|---|---|
| Anchor resolution | `grep -n` per prompt symbol in each cited file | 39/39 resolved, 0 missing |
| Cited file existence | `ls`/`cat` on all 22 cited source files | 22/22 present |
| `lat.md` reference resolution | `ls lat.md/` for the 17 cited documents | 17/17 present |
| Zero-caller check | `grep -rn <symbol>` across `src/farmbench` | key helpers have live callers (see table) |
| Runtime behaviour | **not run** | — |

Evidence classes: `source-verified` for all rows below; `committed-artifact` only where a
test file is named; `runtime-probed` = none.

## Prompt-cited source symbol anchors

| Anchor | Line | Exported | Live caller(s) |
|---|---|---|---|
| `src/farmbench/engine/labor.ts#WorkerState` | 80 | yes | `hire_worker`, observation, scheduler |
| `src/farmbench/engine/labor.ts#workerAvailable` | 518 | yes | `capacityResourcesForState`, `operatorQualifiedForOperation`, `soil_test`, `delegateWorkOrder` |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | 178 | yes | `createLaborSystem`, `soil_test`, `assign_task` |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | 402 | yes | `createLaborSystem` Night settlement |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | 601 | yes | registered in `tick` system list |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | 551 | internal | `createLaborSystem` (both hired and owner-only paths) |
| `src/farmbench/engine/labor-system.ts#rollInjury` | 246 | internal | `createLaborSystem` Night pass |
| `src/farmbench/engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS` | 6 | yes | `onboardingRampDays` (→ `onboardingHoursFactorForWorker`, `capacityResourcesForState`, `planChore`) |
| `src/farmbench/engine/labour-management.ts#hireWorker` | 23 | yes | `hire_worker` handler |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | 726 | yes | `hire_worker`, `get_hire_market` |
| `src/farmbench/engine/labour-management.ts#trainWorker` | 523 | yes | `train_worker` handler |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | 785 | yes | `payrollPenaltyNight` (finance-system) |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | 801 | yes | `pay_payroll`, Night comp quote |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | 54 | yes | `planChore`, `verifyTask`, `delegateWorkOrder`, observation |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | 434 | yes | `planChore`, scheduler attendance, observation |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | 350 | yes | `createSchedulerSystem`, `get_action_capacity` |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | 1342 | yes | `crop-completion-harvest.ts`, milking, `assign_task` preview |
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | 42 | yes | `setWorkerSpecialty`, `operatorQualifiedForOperation`, observation |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | 6 | yes | `worker-performance.ts` (report), observation |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | 13 | yes | `createLaborSystem` quit roll, observation |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceTier` | 42 | yes | `get_worker_performance` |
| `src/farmbench/engine/worker-performance.ts#coachWorker` | 139 | yes | `coach_worker` handler |
| `src/farmbench/engine/worker-performance.ts#warnWorker` | 170 | yes | `warn_worker` handler |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | 198 | yes | `set_autonomy_policy` handler |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | 845 | yes | `delegate_work_order` handler |
| `src/farmbench/engine/delegation.ts#verifyTask` | 270 | yes | `verify_task` handler |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | 331 | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | 15 | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | 20 | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | 33 | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/tick.ts#runTick` | 83 | yes | `advancePhase` loop, invariants |
| `src/farmbench/engine/observe.ts#buildObservation` | 5509 | yes | runner observation loop, `get_observation` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | 150 | yes | all labor/soil/payroll postings |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | 1408 | yes | terminal scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | 256 | yes | `runTick`, persisted reads |

## Prompt-cited post-remediation symbols

| Anchor | Line | Exported | Live caller |
|---|---|---|---|
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | 45 | yes | `verifyTask` |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | 71 | yes | `setSpendLimit` |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | 492 | yes | observation (`buildObservation` reputation path) |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | 340 | yes | `createLaborSystem` night gate, scheduler |

## Additional constants verified

| Anchor | Line | Value |
|---|---|---|
| `src/farmbench/engine/labour-ramp.ts#FIELD_WORK_MIN_SKILL` | 14 | `0.5` |
| `src/farmbench/engine/labour-ramp.ts#ONBOARDING_HOURS_MULTIPLIER` | 21 | `1.25` |
| `src/farmbench/engine/labour-ramp.ts#ONBOARDING_RAMP_PEAK_EXTRA_DAYS` | 24 | `2` |
| `src/farmbench/engine/task-assignments.ts#VAGUE_HOURS_MULTIPLIER` | 197 | `1.5` |
| `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` | 371 | `12` |
| `src/farmbench/engine/labor.ts#fatigueGainForHours` | 170 | `min(100, 5 * max(0, hours - 8))` |
| `src/farmbench/engine/delegation.ts#FOREMAN_TASK_ALLOWLIST` | 682 | 9 chores; no `scouting_transect`, includes `ditch_mowing` |
| `src/farmbench/engine/delegation.ts#FOREMAN_BLOCKED_OPERATIONS` | 688 | `['spray', 'harvest']` |
| `src/farmbench/catalog/data/labour/labour.json` wage bands | n/a | field 1500–2600; machinery 1800–3200; livestock 1600–2800; logistics 1700–3000 |

## Source files cited

- `src/farmbench/engine/labor.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/labour-ramp.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/task-assignments.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/workforce.ts` — present
- `src/farmbench/engine/crew-morale.ts` — present
- `src/farmbench/engine/worker-performance.ts` — present
- `src/farmbench/engine/delegation.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/soil-test.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/tools/registry/labor.ts` — present
- `src/farmbench/tools/registry/labor-payroll.ts` — present
- `src/farmbench/tools/registry/labor-performance.ts` — present
- `src/farmbench/tools/registry/labor-training.ts` — present
- `src/farmbench/tools/registry/workforce.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/delegation.ts` — present
- `src/farmbench/catalog/data/labour/labour.json` — present

## `lat.md` references resolved

`machinery-labor.md`, `crops.md`, `crop-operations.md`, `land-water.md`,
`precision-agronomy.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `finance.md`, `finance-night.md`, `scoring.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` — all present.

## Committed artifacts (not proof of current behaviour)

- `tests/unit/entity-readiness/workers-field-worker.test.ts` — 22 tests for FW-01..FW-10
  (wage band, night recovery, ramp capacity, worker-bound chores, market wage, observation,
  injury, autonomy, chore fatigue, skill floors). Named as coverage, not executed here.
- `tests/unit/engine/soil-test.test.ts` — turnaround 1–3 days.
- `tests/scheduler-capacity.test.ts` — `onboardingHoursFactorForWorker`.

## What was not verified

- No fixed-seed public-dispatcher probe (optional only with operator authorization).
- No 365-day replay, no terminal state check, no second-season durability check.
- No economic viability claim is made: one seed or the scripted reference does not
  establish field-worker profitability.
- Runtime behaviour of any stage remains `not re-probed`.
