# Stage 2: Best/worst assignment and working conditions

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner band 12 h / 1.5x | `OWNER_OPERATOR_BANDS` (`labor.ts:289-292`) from catalog (12, 1.5) | source-verified | overtime multiplier applied in Night (`labor-system.ts:894`) and field-work (`tools/registry/field-work.ts:826`) |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:337-348`) | source-verified | `hoursWorkedToday + requested ≤ shiftHours × 1.5`; owner hours skipped by `recordOperatorHoursWorked` (`:361`) |
| Fatigue accrual | `updateWorkerDay` (`labor.ts:112-132`), `fatigueGainForHours` (`:107-109`) | source-verified | `5×(hours−8)` capped 100; nightly recovery 12 (`:141`) |
| Skill/exemption | `operatorQualifiedForOperation` (`scheduler/index.ts:270-393`) | source-verified | owner exempt from hired certs/specialties but not fatigue/injury/road rule |
| Meaningful solo work | `crewStrategyHint` (`labour-management.ts:158-169`) | source-verified | solo run viable; owner hours + `rest_until_fit` |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Owner bookings flow through `start_work_order`/`assign_task` tools; no owner-only shadow mutation path. |
| Reachable | Owner capacity via `ownerHoursForState` (`capacity.ts:370-389`); over-cap requests gated by `withinOperatorDailyShiftCap`. |
| Executed | Scheduler binds owner when `operatorQualifiedForOperation` passes (`:270`); `slipForOperator` (`:195-224`) slows hero schedules via wellbeing. |
| Effective | Fatigue is persisted on `extendedSystems.wellbeing` and changes capacity/slip; overtime premium is economically visible via catalog multiplier. |
| Observable/recoverable | `buildObservation` publishes owner `hours`, `laborFactor`, fatigue and `coverageHint` (`observe.ts:2714-2739`); `rest_until_fit` enables recovery. |
| Settled/durable | Day-end owner state written in Night pass (`labor-system.ts:678,767,1256`). |
| Repeatable/economical | Deterministic fatigue/slip math; no fixed-seed run. |

## Stage-specific trace

The owner_operator band is catalog-derived, not caller-supplied (OWN-04: provenance estimate/low). Pushing beyond 12 h produces an overtime band, not silent extra hours: `workerWithinDailyShiftCap` (`labor.ts:323-334`) and `withinOperatorDailyShiftCap` bound the day; within Night and field-work passes the overtime multiplier is `OWNER_OPERATOR_BANDS.overtimeMultiplier`. High-judgment supervision/scouting is unbounded by hired certifications because the owner branch returns true for ordinary operations (`scheduler/index.ts:278-289`).

## Stage findings and fixes

OWN-04 (Low), OWN-05 (Low, stage 4). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a 10 h owner day on a 12 h band pays regular hours with no premium.
- Negative: a 13 h request is rejected by the daily cap; fatigue ≥90 removes owner availability.
- Probe status: **not run**.
