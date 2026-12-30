# Scheduling, capacity and fatigue.

## Scope

Verify a standing duty set with `setStandingDuty` places the operator on the right days, that `workerAvailable` respects duty assignments, hours and fatigue, and that `runNightDomainPasses` advances rest and availability at Night. Check that one operator cannot drive two machines at once, that fatigue or overtime changes no-show or injury risk via `noShowProbFor` and `heatInjuryFactor`, and that an over-capacity request queues or routes to a contractor with an actionable activation path rather than being paid and dropped.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `manage_workforce action=roster`, `assign_task` (harvest_support, ditch_mowing) | source-verified | Partial |
| Reachable | `setStandingDuty` requires `isCareTask(task)` | source-verified | Partial |
| Executed | `scheduler/index.ts#createSchedulerSystem` claimedOperatorIds / claimedMachineIds prevent double-booking; `advanceDelegationNight` → `advanceStandingDuties` | source-verified | Pass |
| Effective | `workerAvailable`, `workerWithinDailyShiftCap`, `fatigueGainForHours`, `noShowProbFor` rolled for work orders | source-verified | Pass |
| Observable | `get_action_capacity` publishes `choreHoursReserved`, `ownerHoursStatusForState` | source-verified | Pass |
| Settled | `labor-system.ts#createLaborSystem` applies day-scoped order/duty hours once, resets daily seam at Night | source-verified | Pass |

## Trace

- **Double-booking:** the scheduler's `claimedMachineIds` / `claimedOperatorIds`
  sets start from bound order holders and grow as active orders claim units; two
  orders cannot share one machine or one operator.
- **Fatigue / rest:** `workerAvailable` gates on fatigue < 90; Night recovery
  applies `NIGHT_FATIGUE_RECOVERY_POINTS` (12).
- **No-show / injury:** `noShowProbFor` feeds `rollTaskAttendance` at
  `scheduler/index.ts` for bound work-order operators (a no-show pauses the
  order with zero progress and no wages). `heatInjuryFactor` raises injury odds
  at Night.
- **Duty hours:** `createLaborSystem` counts duty completion hours only at
  Night (`dutyHoursForWorkerOnDay`) and work-order hours on interactive ticks,
  so hours are not double-counted (MO-05 appears resolved in source).
- **Gap (F-03):** `setStandingDuty` only accepts care tasks, so a
  `machine_operator` has no standing field/harvest roster; only
  `setSprayStandingDuty` exists outside care duties.
- **Gap (F-07):** `rollWorkerReliabilityNight` updates reliability only from
  standing-duty completions, not work-order attendance.

## Outcome

**Partial.** Capacity, fatigue, no-show and double-booking gates are live; the
standing-duty roster cannot express a machinery duty and reliability does not
respond to work-order attendance.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
