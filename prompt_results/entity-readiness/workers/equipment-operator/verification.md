# Verification — Equipment operator

Static re-verification against the current `src/` and `lat.md/` tree (commit `412ab859d`) for `prompts/plan-prompt/workers-03-equipment-operator.md`. No runtime probe was run, no live model provider was used, and `bun test` / the full check chain were not executed.

## Evidence-class legend

- **source-verified** — read directly from current source during this audit.
- **committed-artifact** — checked-in catalog/script data read directly.
- **runtime-probed** — none in this report.
- **historical** — carried from an earlier audit only for ID continuity; never used to assert current status.

## Source symbol anchors (re-checked this pass)

All 45 prompt-listed source anchors resolve to an existing file and symbol (`grep`-verified). Two are intentionally module-private (`rollInjury`, `runNightDomainPasses`) and one constant was located in `task-assignments.ts` rather than `scheduler/index.ts` (`FARM_CDL_EXEMPT_MILES`), which the stage docs record correctly.

```text
OK  src/farmbench/engine/labor.ts#WorkerState
OK  src/farmbench/engine/labor.ts#workerAvailable
OK  src/farmbench/engine/labor.ts#updateWorkerDay
OK  src/farmbench/engine/labor.ts#settleWorkerPay
OK  src/farmbench/engine/labor-system.ts#createLaborSystem
OK  src/farmbench/engine/labor-system.ts#rollInjury           (private — OPE-04)
OK  src/farmbench/engine/labour-management.ts#hireWorker
OK  src/farmbench/engine/labour-management.ts#hireMarketCandidate
OK  src/farmbench/engine/labour-management.ts#trainWorker
OK  src/farmbench/engine/labour-management.ts#payrollPenaltyCents
OK  src/farmbench/engine/labour-management.ts#workersCompPremiumCents
OK  src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND
OK  src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES
OK  src/farmbench/engine/workforce.ts#CERT_EXAM_IDS
OK  src/farmbench/engine/workforce.ts#attemptCertification
OK  src/farmbench/engine/workforce.ts#workerSkillFactor
OK  src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation
OK  src/farmbench/engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION
OK  src/farmbench/engine/scheduler/index.ts#WPS_REQUIRED_CERTIFICATION
OK  src/farmbench/engine/scheduler/index.ts#HAUL_MIN_SKILL
OK  src/farmbench/engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES
OK  src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState
OK  src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS
OK  src/farmbench/engine/task-assignments.ts#noShowProbFor
OK  src/farmbench/engine/task-assignments.ts#TASK_OVERTIME_MULTIPLIER
OK  src/farmbench/engine/crew-morale.ts#moraleBand
OK  src/farmbench/engine/crew-morale.ts#resignationRisk
OK  src/farmbench/engine/worker-performance.ts#workerPerformanceTier
OK  src/farmbench/engine/worker-performance.ts#coachWorker
OK  src/farmbench/engine/worker-performance.ts#warnWorker
OK  src/farmbench/engine/worker-performance.ts#setAutonomyPolicy
OK  src/farmbench/tools/registry/labor.ts#laborToolEntries
OK  src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries
OK  src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries
OK  src/farmbench/tools/registry/workforce.ts#workforceToolEntries
OK  src/farmbench/tools/registry/delegation.ts#delegationToolEntries
OK  src/farmbench/engine/tick.ts#runTick
OK  src/farmbench/engine/observe.ts#buildObservation
OK  src/farmbench/engine/ledger.ts#postLedgerEntry
OK  src/farmbench/engine/scoring.ts#scoreFarmRun
OK  src/farmbench/engine/state/invariants.ts#assertStateInvariants
OK  src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT
OK  src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER
OK  src/farmbench/engine/work-windows.ts#workWindowGateForOrder
OK  src/farmbench/engine/work-windows.ts#workWindowOperationForOrder
```

## Domain evidence collected (source-verified)

| Area | Evidence |
|---|---|
| Default role / wage band | `tools/registry/labor.ts:363` default `operator`; `:463` `ROLE_WAGE_BAND[role]`; `:504` `WAGE_OUT_OF_BAND`; `catalog/data/labour/labour.json` machinery 1800–3200 |
| Seed state | `tools/registry/labor.ts:572` no-show, `:632` fatigue 0, `:638` morale 75; certs rejected at hire |
| Availability / caps | `engine/labor.ts:518` `workerAvailable`; `:526` fatigue < 90; `:527` shift×1.5; `:604` `withinOperatorDailyShiftCap` |
| Scheduler no-show | `engine/scheduler/index.ts:921-944` roll with `taskSeq: completedClock.ticks` (OPE-07) |
| Schedule patch | `tools/registry/labor.ts:1020-1047` `timeOffDays` default 0 overwrite (OPE-01) |
| Exhaustion | `scheduler/index.ts` pause `operator_exhausted`; activation/resume return `OPERATOR_EXHAUSTED` |
| Cert/skill gates | `WORKER_SPECIALTIES` / `SPECIALTY_FOR_OPERATION`; `SPRAY_REQUIRED_CERTIFICATION`; `WPS_REQUIRED_CERTIFICATION`; `HAUL_MIN_SKILL`; `FARM_CDL_EXEMPT_MILES` |
| Review authority | `delegation.ts:700` `FOREMAN_BLOCKED_OPERATIONS`; `verifyTask` autonomy/threshold; `task.managerId` linkage |
| Injury | `labor-system.ts:246` `rollInjury` private; `WORKER_INJURY`; availability via `workerAvailable` |
| Observation | `observe.ts` / `observe-views.ts` worker view; `observe-alerts.ts:5680-5687` calibration enabling tool |
| Invariant gap | `state/invariants-foundation.ts` wage is non-negative only (OPE-08) |

## Negative evidence / limits

- **No fixed-seed 365-day public-dispatcher probe** was executed: no operator authorisation was given and the task explicitly restricts runtime probes. All "executed/settled/repeatable" results are therefore source-level only.
- **No `bun test` and no full check chain** were run (prompt instruction).
- **No live model provider** was used.
- **`lat check` was not run**; OPE-05 (citation drift) is left as "not re-verified".
- **No source, tests, catalogs, config or `lat.md/` files were modified.**

## Summary

- Prompt-listed source anchors checked: 45, all resolve (2 private by design; 1 constant corrected to `task-assignments.ts`).
- Stage verdicts: 11 partially functional (source-verified), 1 fully functional (observation, source-verified), 1 not established (economics/repeatability, source-only).
- **Overall verdict: Partially functional** — technical support present with defects; economic viability not established.
- Open findings: OPE-07 (High), OPE-01 (Medium), OPE-04/08/09 (Low).


## Implementation pass (regression verification)

The five open findings were already fixed in the shared tree. This pass added and
ran one targeted test file:

```
$ bun test tests/unit/entity-readiness/workers-equipment-operator-findings.test.ts
10 pass, 0 fail, 112 expect() calls
```

Per-finding assertions exercised:

- **OPE-07** — `runScheduler` day-scoped no-show key: same worker/day across
  `morning|afternoon|evening` ticks returns one outcome over 40 seeds;
  `noShowProb=0` never pauses and the order progresses.
- **OPE-01** — `set_worker_schedule timeOffDays=14` then `shiftHours=10` keeps
  `timeOffDays===14`; explicit `0` clears; `70` → `VALIDATION_ERROR`.
- **OPE-08** — `assertStateInvariants` throws `/labour worker/` for operator
  wage 1000 or 5000; passes at band edges 1800 and 3200.
- **OPE-04** — `rollInjury` imported directly from `engine/labor-system.ts`:
  below hours threshold no-op; fatigue-95 injury count > fresh+certified count
  over 2000 seeds; `injuryRiskFor` ordering matches; injured worker never
  re-injured.
- **OPE-09** — bare `hire_worker` skill equals the `get_hire_market` ceiling;
  declared skill 2 is clamped and echoed in `ignoredArgs.skill`.

Not re-run (per task limits): full suite, repo-wide typecheck, `lat check`,
builds, golden regeneration, fixed-seed 365-day probe.

Known unrelated red test observed while sampling: `workers-equipment-operator.test.ts`
EO-03 "a present operator progresses" now fails on the newer `withinSpendAuthority`
/ `equipment_training` gate (no `spendLimitCents` seam in that fixture). Out of
this report's findings; not modified.
