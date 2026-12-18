# Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

**Verdict: Partially functional** — the mechanics are fully live; the capacity throttle is not labeled in the readout (FW-02, Medium) and the per-assignment factors are not explicit (FW-04, Low). [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `ONBOARDING_RAMP_DAYS = 14` live | Constant 14; +2 in planting/harvest/calving; ramp ends when skill ≥ 0.8 | `labour-ramp.ts#ONBOARDING_RAMP_DAYS:6`, `#onboardingRampDays:55–65` | source-verified |
| 1.25× hours while ramping | `onboardingHoursFactorForWorker` returns 1.25 when `onboardingRampDaysRemaining > 0`; applied to `effectiveHours` in `planChore` | `labour-ramp.ts#onboardingHoursFactorForWorker:87–95`; `task-assignments.ts:1036–1050` | source-verified |
| 1.5× vague instructions | `VAGUE_HOURS_MULTIPLIER = 1.5` applied before the ramp factor | `task-assignments.ts:197,1049` | source-verified |
| Ramp in `capacityResourcesForState` | `effectiveWorkerCrew += 1/onboardingHoursFactorForWorker(...)`; `effectiveCrewHoursFactor` includes `clarityFactor = 1/(1+vagueShare×0.5)`; consumed by `phaseCapacity` at `:479` | `scheduler/capacity.ts#capacityResourcesForState:343–397,479` | source-verified |
| `updateWorkerDay` adds `5 × max(0,hours−8)` | `fatigueGainForHours` used by `updateWorkerDay` and `dailyLaborCycle` | `labor.ts:170–175,190–193`; `labor-system.ts:174–177` | source-verified |
| `runNightDomainPasses` subtracts 12 at night | `NIGHT_FATIGUE_RECOVERY_POINTS = 12`, applied through `nightFatigueAfterRecovery` only to employed survivors (and time-off hands) | `labor.ts:371`; `labor-system.ts#nightFatigueAfterRecovery:104–114,747–750,937–941` | source-verified |
| Ramp day count persists across tick | Derived from persisted `hiredYearIndex`/`hiredDay` + `elapsedHireDays` (365-day arithmetic); no per-tick reset | `labour-ramp.ts#elapsedHireDays:34–52`, `#onboardingRampDaysRemaining:68–78` | source-verified |
| Capacity plan ignoring ramp is visibly short | `crewHours`/`availableCrewHours` are reduced by the factor, but the factor itself is not published | `scheduler/capacity.ts:479`; `tools/registry/scheduler.ts#get_action_capacity:265–323` | source-verified — FW-02 |

## Complete trace

- **Public tool / schema:** `get_action_capacity` (`scheduler`, `capacity`, `*`) publishes window hours, crew hours, reserves, queues; `assign_task`/work-order bookings consume the factored capacity; `rest_worker` books fatigue recovery.
- **Registration / availability:** `schedulerToolEntries` single registration; `rest_worker` gated on an employed hand.
- **Handler / execution:** `capacityResourcesForState` builds hired-crew factor; `phaseCapacity` consumes it; `planChore` applies 1.25×/1.5× to hours and `fatigueGainForHours`; `workerWithinDailyShiftCap` enforces the 1.5× shift ceiling.
- **Engine mutation:** worker `fatigue`, `payAccruedCents`, `nightWorkExposure`/`nightWorkRecoveryDays`; `timeOffDays` decrement on the time-off branch.
- **Scheduler / Night caller:** `createLaborSystem` Night branch calls `dailyLaborCycle` then `nightFatigueAfterRecovery`; `runNightDomainPasses` runs performance/delegation/incidents/etc.
- **Persisted state / invariants:** `labour.workers` fatigue and hire stamps; `workerSeams`; `instructionAudits` for vague share; invariants on worker ids.
- **Observation / alert:** `CrewReadinessObservation.rampDaysRemaining`, `fatigue`, `hoursUsedToday`, `lastHoursWorked`; capacity readout shows short hours but not the factor (FW-02).
- **Ledger / NAV:** ramp hours raise accrued pay (1.5× overtime where applicable) and therefore the wages-payable NAV liability; no separate "inefficiency" ledger line (FW-04).
- **Evidence class:** source-verified.

## Findings

- **FW-02 (Medium)** — `effectiveCrewHoursFactor` not published by `get_action_capacity`.
- **FW-04 (Low)** — ramp/vague multipliers not explicit on assignment results.
