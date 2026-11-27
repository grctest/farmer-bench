# Stage 3: onboarding

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ramp days and phase extension | get_worker_performance, hire result | `onboardingRampDays` published on hire | `labour-management.ts` and `labour-ramp.ts:72` remaining-days helper | Task planning via `planChore`/attendance | worker seam | `onboardingDays` in result | n/a | labour-ramp.ts:54,72 | source-verified |
| Ramp affects execution | assign_task, field work | `FIELD_WORK_MIN_SKILL` 0.5 | `ONBOARDING_HOURS_MULTIPLIER` 1.25 while ramping | scheduler binds qualified hands | fatigue/hours on worker | n/a | labour charge | labour-ramp.ts, scheduler/index.ts | source-verified |
| Recovery and repeat hires | get_worker_performance | Ramp ends at skill 0.8 | Remaining-days helper uses elapsed days | Night attendance roll | worker record | no completion readout | n/a | labour-ramp.ts:72 | source-verified |

## Complete source trace

`onboardingRampDays` is 14 days, extended by 2 in peak phases, with a 1.25 hours multiplier and a 0.5 field-work skill floor (`lat.md/machinery-labor.md:45`). The internal remaining-days helper at labour-ramp.ts:72 proves the ramp is not a constant read, but the agent-facing read only publishes `onboardingDays` (H-03). Hired hands create real scheduler slots through `capacityResourcesForState`.

## Stage findings

- H-03: ramp completion is not observable.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
