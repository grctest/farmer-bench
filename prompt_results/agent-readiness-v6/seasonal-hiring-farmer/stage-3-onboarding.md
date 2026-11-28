# Stage 3: onboarding

**Verdict:** Fully functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ramp days are computed from skill and phase | `hire_worker` | `onboardingRampDays` published | affects attendance/planning | task system | worker ramp seam | n/a | n/a | labour-ramp.ts#onboardingRampDays | source-verified |
| Remaining days are observable and complete | `get_worker_performance`, observation | `rampDaysRemaining` published | elapsed-day helper used by attendance | task system | ramp seam | observe-alerts | n/a | labour-ramp.ts#onboardingRampDaysRemaining | source-verified |
| Hired hands create real scheduler slots | `assign_task`, `capacityResourcesForState` | live | attendance/availability gating | scheduler | crew state | n/a | n/a | labor.ts#workerAvailable, scheduler/capacity.ts | source-verified |

## Complete source trace

`onboardingRampDays` feeds task planning and attendance; `onboardingRampDaysRemaining` is now published as `rampDaysRemaining` by the hire tool and consumed by observation and `planChore`, so the ramp shrinks with elapsed days and has a completion path (H-03 resolved). `planChore`, `rollTaskAttendance`, `workerAvailable` and `capacityResourcesForState` are live, so hired hands create real scheduler slots rather than a cosmetic count.

## Stage findings

- H-03 resolved: ramp remaining-days readout published and live.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
