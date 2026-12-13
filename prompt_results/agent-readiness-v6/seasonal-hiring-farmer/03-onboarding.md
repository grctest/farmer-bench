# Stage 3 - Onboarding

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** The ramp is a real elapsed-day clock with peak extension
and a completion path, and both chore planning and scheduler capacity consume
it. Prior H-03 (ramp readout) is confirmed resolved at current source.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | hire readout | `hire_worker` result | - | - | - | `onboardingDays`, `rampDaysRemaining` | - | - | `labor.ts:755-760` | source-verified |
| Executed | ramp clock | - | `elapsedHireDays` | none | - | `hiredYearIndex`, `hiredDay` | - | - | `labour-ramp.ts:33-51` | source-verified |
| Effective | ramp window | - | `onboardingRampDays` | none | - | skill >= 0.8 ends it; peak +2 | - | - | `labour-ramp.ts:54-64` | source-verified |
| Effective | slower hand | - | `onboardingHoursFactorForWorker` | 1.25x hours | `planChore`; `capacityResourcesForState` | - | chore hours; capacity readout | wage hours | `labour-ramp.ts:87-95`; `task-assignments.ts:1041-1047`; `capacity.ts:371-375` | source-verified |
| Observable | planning | `assign_task` | `planChore` | assignment | worker hours | task record | queue | wages | `task-assignments.ts:1041+` | source-verified |

## Trace

- The ramp length is 14 days, plus 2 in planting/harvest/calving, and zero
  once skill >= 0.8 (`labour-ramp.ts:54-64`).
- Remaining days are `total - elapsed`, floored at 0, where elapsed is whole
  crop-year days from the persisted hire stamp across a year boundary
  (`labour-ramp.ts:33-51, 67-77`). The stamp is written at hire
  (`labor.ts:646-647`), so the read is state-derived, not a caller label.
- While ramping, `onboardingHoursFactorForWorker` returns 1.25; `planChore`
  prices chore hours with it (`task-assignments.ts:1041-1047`) and capacity
  divides the crew by it (`capacity.ts:371-375`). After the ramp both return
  the normal value.
- Repeated hires each carry their own stamp and ramp independently; the hire
  result publishes both values (`labor.ts:755-760`), and observation/task
  planning consume the same helper.

## Findings

None. Prior H-03 is resolved at the current symbol owner and is not
re-reported as open.
