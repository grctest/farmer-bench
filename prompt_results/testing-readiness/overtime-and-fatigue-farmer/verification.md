# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. Fixed-seed probes were run (seed `1`); no live model provider and no full-season run.

## Inputs read

- `README.md`
- `lat.md/machinery-labor.md` (`#Labor`, `#Hiring, morale, and comp`, `#Worker skill, authority, and standing rosters`, `#Scheduler capacity and state invariants`)
- `lat.md/scheduler.md` (`#Capacity`, `#Scheduling loop`, `#Supervisor hierarchy`, `#Crew capacity caveat`)
- `lat.md/community-welfare.md` (`#Owner wellbeing`, `#Owner work capacity`)
- `lat.md/scoring.md` (`#NAV and outcomes`, `#Single-authority valuation adjustments`)
- `lat.md/tests/unit-engine.md` was **not** read (excluded by the prompt); the non-test `lat.md` files that name any of the prompt's labour anchors are community-welfare, machinery-labor and scheduler — all read.
- `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/labor.ts#fatigueGainForHours` | yes | yes (line 170) | yes | 6 |
| `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` | yes | yes (line 371) | yes | 4 |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes (line 518) | yes | 40 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes (line 402) | yes | 5 |
| `src/farmbench/engine/labor.ts#failedTaskWithholdingCents` | yes | yes (line 486) | yes | 4 |
| `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` | yes | yes (line 498) | yes | 5 |
| `src/farmbench/engine/delegation.ts#verifyTask` | yes | yes (line 270) | yes | 10 |
| `src/farmbench/engine/delegation.ts#advanceDelegationNight` | yes | yes (line 602) | yes | 6 |
| `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` | yes | yes (line 55) | yes | 7 |
| `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker` | yes | yes (line 87) | yes | 5 |
| `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` | yes | yes (line 779) | yes | 3 |
| `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves` | yes | yes (line 764) | yes | 9 |
| `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours` | yes | yes (line 611) | yes | 7 |
| `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | yes | yes (line 470) | yes | 21 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes (line 350) | yes | 25 |
| `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` | yes | yes (line 527) | yes | 9 |

Supporting symbols verified in place: `workerWithinDailyShiftCap` (line 575), `recordOperatorHoursWorked` (line 613), `dailyLaborCycle` (`labor-system.ts:165`), `createLaborSystem` (`labor-system.ts:601`), `operatorQualifiedForOperation` (`scheduler/index.ts:275`), `workerSkillFactor` (`workforce.ts:1342`), `assign_task` (`tools/registry/labor.ts:1132`), `verify_task` (`tools/registry/delegation.ts:69`), `pay_payroll` (`tools/registry/labor-payroll.ts:19`), `get_action_capacity` (`tools/registry/scheduler.ts:194`).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md#Labor` | yes |
| `lat.md/machinery-labor.md#Hiring, morale, and comp` | yes |
| `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` | yes |
| `lat.md/scheduler.md#Capacity` | yes |
| `lat.md/scheduler.md#Supervisor hierarchy` | yes |
| `lat.md/scheduler.md#Crew capacity caveat` | yes |
| `lat.md/community-welfare.md#Owner work capacity` | yes |
| `lat.md/community-welfare.md#Owner wellbeing` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Fixed-seed probe results

Command: `bun /tmp/probe_overtime.ts` (seed `1`, catalog loaded via `loadCatalogBundle()`, no provider).

```text
fatigueGainForHours(8)=0 (9)=5 (10)=10 (12)=20 (13)=25 (16)=40 (30)=100
workerAvailable(hours 12)=true (12.1)=false (fatigue 89,2)=true (fatigue 90,2)=false

12h/day loop: day 12 night 88, day 30 night 88, final available for 12h true
night recovery: 80 -> 68
night_check 12h: day 8 night 91 available false; day 9 assign_task OPERATOR_EXHAUSTED
single critical chore: night 2 status failed, withheld 0, no CRITICAL_TASK_REVIEW_FAILED notice
critical + next-day accrual: night 2 status failed, withheld 16000, notice present; verify_task -> withheld 0, payable 32000
verify_task invalid outcome -> VALIDATION_ERROR; unknown task -> UNKNOWN_TASK
pay_payroll -> cash 9993750 -> 9976790; second call -> VALIDATION_ERROR
hire skill 0.5 -> onboardingDays 16; 8h request -> effective 10, pay 22000; day 17 -> effective 8, pay 16000
capacity: crew 2, crewHours 12, reserve 1.86, available 11.535; reserve 1000 -> slots 0
assign 13h -> OPERATOR_EXHAUSTED (max 12); 8h then 5h -> second OPERATOR_EXHAUSTED
get_action_capacity bindableCrew rested 2 -> fatigued 90: 1
operatorQualifiedForOperation till at fatigue 90 -> false
runScheduler with overheadReserveHours 1000 -> order queued, progressed 0
workerSkillFactor: skill 1 rest 1.035; skill 0.5 rest 0.985; skill 1 fatigue 90 0.828
```

## Existing test runs

```text
bun test tests/unit/entity-readiness/workers-field-worker.test.ts tests/unit/engine/p1-labor-review.test.ts tests/unit/engine/foreman-autonomy-policy.test.ts tests/unit/engine/p2-capacity-night-controls.test.ts
45 pass / 5 fail
```

| Suite / test | Result |
|---|---|
| `workers-field-worker.test.ts` | 22/22 pass (FW-01..FW-10, including `FW-03 onboarding ramp` and `FW-09 chore fatigue`) |
| `foreman-autonomy-policy.test.ts` | 3/3 pass |
| `p1-labor-review.test.ts` | 4 pass, 1 fail (`pay_payroll prices comp from settled wages even after Night zeroing` → `VALIDATION_ERROR`; the isolated payroll path in the fixed-seed probe passes) |
| `p1-integration-fixes.test.ts -t "critical-review payroll wiring"` | 1/1 pass (fixture injects `payAccruedCents` directly) |
| `p2-capacity-night-controls.test.ts` | 16 pass, 4 fail; all 4 `capacity single-source` tests pass (including `dispatch cannot bind more operators than schedulableCrewSlots` and `a reserve that consumes all crew hours stops dispatch`); failures are in resume/TTL (2), Night 3-strike lock (1) and automation backup-load (1), outside this prompt's path |

## Summary

- Anchors checked: 16; missing: 0
- Zero-caller/legacy anchors: `schedulableCrewSlots` is exported and tested but not used by the scheduler; `schedulableCrewSlots` ignores reserve magnitude (F3)
- lat.md references unresolved: 0
- Runtime probes documented: 1 script (`/tmp/probe_overtime.ts`) plus scheduler-reserve inline probe; no provider/season run
- Pre-existing test failures observed: 5 (see table); none is a gate hole in the fatigue/onboarding/capacity-reserve paths probed here


---

## Post-fix re-verification (2026-12-31)

Re-checked after implementing F1, F2, F4 and repairing F5. Fixed-seed probes rerun at seed `1`; no live model provider, no full-season run, no golden regeneration.

### Probes rerun

```text
bun /tmp/probe_f1_loop.ts
  12h/day: day 2 night 14, day 3 28, day 4 42, day 5 56, day 6 70, day 7 84, day 8 94 (avail12=false)
  day 9 assign_task -> OPERATOR_EXHAUSTED {workerId:"W-F1", fatigue:94, enablingTool:"rest_worker"}
bun /tmp/probe_f2.ts
  assign ditch_mowing (late, 6h): payCents 12000, payAccruedCents 0, pendingReviewPayCents 12000
  night 1: accepted, withheld 0, payable 0
  night 2: failed, withheld 12000, payable 0, CRITICAL_TASK_REVIEW_FAILED notice
  verify_task ok -> verified, withheld 0, payable 12000
bun /tmp/probe_f2_edges.ts
  verify_task bad -> withheld 12000, payable 0, task verified/reviewed_bad
  non-critical water_round -> payAccruedCents 4000 at assign
bun /tmp/probe_f2_auto.ts
  foreman autoVerify: night 1 accepted (pending 16000, payable 0); night 2 verified/reviewed_ok, payable 16000, withheld undefined
bun /tmp/probe_f4.ts
  fresh skill-0.5 harvest factor 0.788; ramped 0.985; skill-1 rested 1.035
```

### Test runs (targeted only)

```text
bun test tests/unit/entity-readiness/workers-field-worker.test.ts
  25 pass / 0 fail (FW-01..FW-13; new FW-11, FW-12, FW-13)

bun test tests/unit/engine/p1-labor-review.test.ts
  5 pass / 0 fail (stale ledger-cash fixture repaired)

bun test tests/unit/final-workers-workers.test.ts -t "documented daily fatigue cycle"
  2 pass / 0 fail (updated to the post-recovery contract)

bun test tests/unit/engine/workforce.test.ts tests/unit/final-workers-workers.test.ts
  24 pass / 0 fail

bun test tests/unit/agent-readiness-v6-crew-development-farmer.test.ts -t "CW-07"
  1 pass / 0 fail

bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts -t "MOS-09"
  2 pass / 0 fail

bun test tests/unit/engine/enh-task-bound.test.ts tests/unit/engine/enh-slice-11.test.ts
  17 pass / 0 fail

bun test tests/unit/tools/delegation-hierarchy.test.ts tests/unit/engine/labour-pay-discipline.test.ts
  16 pass / 0 fail

bun test tests/unit/engine/p1-integration-fixes.test.ts -t "critical-review payroll wiring"
  critical-review Night settlement test passes (3 unrelated lien-guard failures remain in that file)
```

### Static checks

```text
bunx biome check <touched files>
  No fixes applied; 0 errors; 17 pre-existing warnings.

lat check
  No errors reported for lat.md/machinery-labor.md (the 265 repo-wide errors are
  pre-existing in other files/sections).
```

### Known out-of-scope failures observed while running targeted suites

- `tests/unit/engine/p2-capacity-night-controls.test.ts`: coverage fallback (`cellM`), automation backup-load, resume/TTL and Night 3-strike lock.
- `tests/unit/engine/p1-integration-fixes.test.ts`: three lien-guard cases (`sell_bulk_lot`, `sell_fish`).
- `tests/unit/entity-readiness/workers-stockperson.test.ts`: `SP-04` and `SP-07` (`choreHoursReserved` reporting).
- `tests/unit/entity-readiness/workers-equipment-operator.test.ts` / `workers-livestock-worker.test.ts`: 8 scheduler/duty failures.

None of these are in the overtime/fatigue/payroll/onboarding/capacity path this report covers; they are present from parallel work in the shared tree and were left untouched.
